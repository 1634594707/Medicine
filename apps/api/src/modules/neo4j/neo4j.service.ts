import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import neo4j, { Driver, Session } from 'neo4j-driver';

@Injectable()
export class Neo4jService implements OnModuleDestroy {
  private driver: Driver | null = null;

  constructor(private config: ConfigService) {}

  private ensureDriver(): void {
    if (this.driver) return;
    const uri = this.config.get('NEO4J_URI', 'bolt://localhost:7687');
    const user = this.config.get('NEO4J_USER', 'neo4j');
    const password = this.config.get('NEO4J_PASSWORD', 'password');
    this.driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  }

  async onModuleDestroy() {
    if (this.driver) {
      await this.driver.close();
      this.driver = null;
    }
  }

  getDriver(): Driver {
    this.ensureDriver();
    return this.driver!;
  }

  getSession(): Session {
    return this.getDriver().session();
  }

  async run<T = unknown>(query: string, params?: Record<string, unknown>): Promise<T[]> {
    const session = this.getSession();
    try {
      const result = await session.run(query, params);
      return result.records.map((r) => r.toObject() as T);
    } finally {
      await session.close();
    }
  }

  /**
   * 同步单条药品提交到知识图谱（用于双库一致性：关系库提交 -> Neo4j 最终一致）
   *
   * 重要：Neo4j 侧使用 MERGE + 幂等写入，允许事件重复消费。
   */
  async applyDrugSubmissionToGraph(payload: {
    eventId: string;
    submissionType: 'create' | 'update' | 'delete';
    targetDrugId?: string | null;
    drugData?: Record<string, unknown> | null;
  }): Promise<void> {
    const { submissionType, targetDrugId, drugData } = payload;
    const data = (drugData ?? {}) as Record<string, unknown>;

    const drugName =
      (typeof data.name === 'string' ? data.name : undefined) ??
      (typeof data.drug_name === 'string' ? data.drug_name : undefined) ??
      (typeof targetDrugId === 'string' && targetDrugId.trim() ? targetDrugId : undefined);

    if (!drugName) {
      throw new Error(`applyDrugSubmissionToGraph: missing drugName, payload=${payload.eventId}`);
    }

    if (submissionType === 'delete') {
      await this.run(
        `
        MATCH (drug:Drug {name: $drugName})
        DETACH DELETE drug
        `,
        { drugName },
      );
      return;
    }

    const genericName = (data.generic_name ?? data.genericName ?? null) as string | null;
    const usage = (data.usage ?? null) as string | null;
    const description = (data.description ?? null) as string | null;
    const sideEffects = (data.side_effects ?? data.sideEffects ?? null) as string | null;
    const precautions = (data.precautions ?? null) as string | null;

    const toArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

    const normalizeDiseaseItem = (x: unknown): { name: string; priority?: number; dosage?: string } | null => {
      if (typeof x === 'string') return { name: x };
      if (!x || typeof x !== 'object') return null;
      const obj = x as Record<string, unknown>;
      const name = (obj.name ?? obj.disease_name ?? obj.diseaseName) as string | undefined;
      if (!name) return null;
      const priorityRaw = obj.priority ?? obj.severity ?? null;
      const priority = typeof priorityRaw === 'number' ? priorityRaw : undefined;
      const dosage = (obj.dosage ?? obj.drug_dosage ?? null) as string | null | undefined;
      return { name, priority, dosage: typeof dosage === 'string' ? dosage : undefined };
    };

    const normalizeContraItem = (
      x: unknown,
    ): { name: string; reason?: string; severity?: number } | null => {
      if (typeof x === 'string') return { name: x };
      if (!x || typeof x !== 'object') return null;
      const obj = x as Record<string, unknown>;
      const name = (obj.name ?? obj.disease_name ?? obj.diseaseName) as string | undefined;
      if (!name) return null;
      const reason = (obj.reason ?? obj.contra_reason ?? null) as string | null | undefined;
      const severityRaw = obj.severity ?? null;
      const severity = typeof severityRaw === 'number' ? severityRaw : undefined;
      return { name, reason: typeof reason === 'string' ? reason : undefined, severity };
    };

    const normalizeIngredientItem = (
      x: unknown,
    ): { name: string; amount?: string; unit?: string } | null => {
      if (typeof x === 'string') return { name: x };
      if (!x || typeof x !== 'object') return null;
      const obj = x as Record<string, unknown>;
      const name = (obj.name ?? obj.ingredient_name ?? obj.ingredientName) as string | undefined;
      if (!name) return null;
      const amount = (obj.amount ?? null) as string | null | undefined;
      const unit = (obj.unit ?? null) as string | null | undefined;
      return { name, amount: typeof amount === 'string' ? amount : undefined, unit: typeof unit === 'string' ? unit : undefined };
    };

    const normalizeInteractionItem = (
      x: unknown,
    ): { drug: string; type?: string; severity?: number; description?: string } | null => {
      if (!x || typeof x !== 'object') return null;
      const obj = x as Record<string, unknown>;
      const drug = (obj.drug ?? obj.name ?? obj.target ?? null) as string | null;
      if (!drug) return null;
      const type = (obj.type ?? null) as string | null;
      const severityRaw = obj.severity ?? null;
      const severity = typeof severityRaw === 'number' ? severityRaw : undefined;
      const description = (obj.description ?? null) as string | null;
      return {
        drug,
        type: typeof type === 'string' ? type : undefined,
        severity,
        description: typeof description === 'string' ? description : undefined,
      };
    };

    const treats = toArray(data.treats ?? data.indications ?? data.indication ?? []).map(normalizeDiseaseItem).filter(Boolean) as Array<
      { name: string; priority?: number; dosage?: string }
    >;
    const contraindications = toArray(data.contraindications ?? data.contraindication ?? []).map(normalizeContraItem).filter(Boolean) as Array<
      { name: string; reason?: string; severity?: number }
    >;
    const ingredients = toArray(data.ingredients ?? data.active_ingredients ?? data.activeIngredients ?? []).map(normalizeIngredientItem).filter(Boolean) as Array<
      { name: string; amount?: string; unit?: string }
    >;
    const interactions = toArray(data.interactions ?? data.interaction ?? []).map(normalizeInteractionItem).filter(Boolean) as Array<
      { drug: string; type?: string; severity?: number; description?: string }
    >;

    await this.run(
      `
      MERGE (drug:Drug {name: $drugName})
      SET drug.generic_name = $genericName,
          drug.usage = $usage,
          drug.description = $description,
          drug.side_effects = $sideEffects,
          drug.precautions = $precautions
      WITH drug

      UNWIND $treats AS treat
      MERGE (d:Disease {name: treat.name})
      MERGE (drug)-[r:TREATS]->(d)
      SET r.priority = treat.priority,
          r.dosage = treat.dosage

      WITH drug
      UNWIND $contraindications AS c
      MERGE (ci:Disease {name: c.name})
      MERGE (drug)-[rc:CONTRAINDICATION]->(ci)
      SET rc.reason = c.reason,
          rc.severity = c.severity

      WITH drug
      UNWIND $ingredients AS ing
      MERGE (i:Ingredient {name: ing.name})
      MERGE (drug)-[ri:CONTAINS]->(i)
      SET ri.amount = ing.amount,
          ri.unit = ing.unit

      WITH drug
      UNWIND $interactions AS inter
      MERGE (other:Drug {name: inter.drug})
      MERGE (drug)-[rr:INTERACTION]->(other)
      SET rr.type = inter.type,
          rr.severity = inter.severity,
          rr.description = inter.description
      `,
      {
        drugName,
        genericName,
        usage,
        description,
        sideEffects,
        precautions,
        treats,
        contraindications,
        ingredients,
        interactions,
      },
    );
  }

  async verifyConnectivity(): Promise<boolean> {
    try {
      await this.getDriver().verifyConnectivity();
      return true;
    } catch {
      return false;
    }
  }
}
