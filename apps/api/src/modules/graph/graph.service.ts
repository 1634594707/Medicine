import { Injectable } from '@nestjs/common';
import { Neo4jService } from '../neo4j/neo4j.service';
import { RedisService } from '../redis/redis.service';
import { createHash } from 'crypto';

export interface DiseaseResult {
  name: string;
  description?: string;
  matchCount: number;
  drugs: DrugBrief[];
}

export interface DrugBrief {
  name: string;
  usage?: string;
  priority?: number;
}

export interface DrugDetail {
  name: string;
  genericName?: string;
  description?: string;
  usage?: string;
  sideEffects?: string;
  precautions?: string;
  treats: string[];
  contraindications: string[];
  ingredients: string[];
  interactions: { drug: string; severity?: number }[];
}

export interface DiseaseNetworkNode {
  id: string;
  label: string;
  type: string;
  properties: Record<string, unknown>;
}

export interface DiseaseNetworkEdge {
  source: string;
  target: string;
  type: string;
}

export interface DiseaseNetworkResult {
  nodes: DiseaseNetworkNode[];
  edges: DiseaseNetworkEdge[];
}

@Injectable()
export class GraphService {
  constructor(private neo4j: Neo4jService, private redis: RedisService) {}

  private async getCacheVersion(): Promise<number> {
    if (!this.redis.isEnabled()) return 1;
    const v = await this.redis.getString('graph_cache_version');
    const n = v ? Number(v) : 1;
    return Number.isFinite(n) && n > 0 ? n : 1;
  }

  private cacheKey(prefix: string, version: number, raw: string): string {
    const h = createHash('md5').update(raw).digest('hex');
    return `${prefix}:v${version}:${h}`;
  }

  async queryBySymptoms(symptoms: string[]): Promise<{ diseases: DiseaseResult[]; drugs: DrugBrief[] }> {
    if (!symptoms.length) return { diseases: [], drugs: [] };

    const cacheVersion = await this.getCacheVersion();
    const cacheKey = this.cacheKey('graph:bySymptoms', cacheVersion, JSON.stringify(symptoms));
    if (this.redis.isEnabled()) {
      const cached = await this.redis.getString(cacheKey);
      if (cached) {
        return JSON.parse(cached) as { diseases: DiseaseResult[]; drugs: DrugBrief[] };
      }
    }

    const records = await this.neo4j.run<{
      disease_name: string;
      disease_desc: string;
      drugs: { name: string; usage?: string; priority?: number }[];
      match_count: number | string;
    }>(
      `
      MATCH (s:Symptom)-[:INDICATES]->(d:Disease)<-[t:TREATS]-(drug:Drug)
      WHERE s.name IN $symptoms
      WITH d, drug, t, count(DISTINCT s) as symptom_match_count
      ORDER BY symptom_match_count DESC, t.priority DESC
      WITH d, collect(DISTINCT {name: drug.name, usage: drug.usage, priority: t.priority})[0..5] as drugs, max(symptom_match_count) as match_count
      RETURN d.name as disease_name, d.description as disease_desc, drugs, match_count
      ORDER BY match_count DESC
      LIMIT 5
      `,
      { symptoms },
    );

    const diseases: DiseaseResult[] = records.map((r) => ({
      name: r.disease_name,
      description: r.disease_desc,
      matchCount: Number(r.match_count ?? 0),
      drugs: r.drugs ?? [],
    }));

    const drugSet = new Map<string, DrugBrief>();
    for (const d of diseases) {
      for (const drug of d.drugs) {
        if (drug?.name && !drugSet.has(drug.name)) {
          drugSet.set(drug.name, { name: drug.name, usage: drug.usage, priority: drug.priority });
        }
      }
    }

    const result = { diseases, drugs: Array.from(drugSet.values()) };
    if (this.redis.isEnabled()) {
      await this.redis.setex(cacheKey, 3600, JSON.stringify(result));
    }
    return result;
  }

  async queryDrugDetails(drugName: string): Promise<DrugDetail | null> {
    const cacheVersion = await this.getCacheVersion();
    const cacheKey = this.cacheKey('graph:drugDetails', cacheVersion, drugName);
    if (this.redis.isEnabled()) {
      const cached = await this.redis.getString(cacheKey);
      if (cached) return JSON.parse(cached) as DrugDetail | null;
    }

    const records = await this.neo4j.run<{
      drug: { properties?: Record<string, unknown> };
      treats: string[];
      contraindications: string[];
      ingredients: string[];
      interactions: { drug: string; severity?: number }[];
    }>(
      `
      MATCH (drug:Drug {name: $drugName})
      OPTIONAL MATCH (drug)-[:TREATS]->(d:Disease)
      WITH drug, collect(DISTINCT d.name) as treats
      OPTIONAL MATCH (drug)-[:CONTRAINDICATION]->(ci:Disease)
      WITH drug, treats, collect(DISTINCT ci.name) as contraindications
      OPTIONAL MATCH (drug)-[:CONTAINS]->(ing:Ingredient)
      WITH drug, treats, contraindications, collect(DISTINCT ing.name) as ingredients
      OPTIONAL MATCH (drug)-[inter:INTERACTION]->(other:Drug)
      RETURN drug, treats, contraindications, ingredients,
             collect(DISTINCT {drug: other.name, severity: inter.severity}) as interactions
      LIMIT 1
      `,
      { drugName },
    );

    if (!records.length) return null;

    const r = records[0];
    const props = (r.drug?.properties ?? {}) as Record<string, unknown>;
    const treats = (r.treats ?? []).filter((x): x is string => typeof x === 'string');
    const contraindications = (r.contraindications ?? []).filter((x): x is string => typeof x === 'string');
    const ingredients = (r.ingredients ?? []).filter((x): x is string => typeof x === 'string');
    const interactions = (r.interactions ?? [])
      .filter((i) => typeof i?.drug === 'string')
      .map((i) => ({ drug: i.drug as string, severity: i.severity }));

    const result: DrugDetail = {
      name: (props.name as string) ?? drugName,
      genericName: props.generic_name as string | undefined,
      description: props.description as string | undefined,
      usage: props.usage as string | undefined,
      sideEffects: props.side_effects as string | undefined,
      precautions: props.precautions as string | undefined,
      treats,
      contraindications,
      ingredients,
      interactions,
    };

    if (this.redis.isEnabled()) {
      await this.redis.setex(cacheKey, 3600, JSON.stringify(result));
    }
    return result;
  }

  async queryDiseaseNetwork(diseaseName: string): Promise<DiseaseNetworkResult> {
    const cacheVersion = await this.getCacheVersion();
    const cacheKey = this.cacheKey('graph:diseaseNetwork', cacheVersion, diseaseName);
    if (this.redis.isEnabled()) {
      const cached = await this.redis.getString(cacheKey);
      if (cached) return JSON.parse(cached) as DiseaseNetworkResult;
    }

    const records = await this.neo4j.run<Record<string, unknown>>(
      `
      MATCH (d:Disease {name: $diseaseName})-[r]-(related)
      RETURN d, type(r) as relType, related
      LIMIT 50
      `,
      { diseaseName },
    );

    const nodeMap = new Map<string, DiseaseNetworkNode>();
    const edges: DiseaseNetworkEdge[] = [];

    for (const rec of records) {
      const d = rec.d as { elementId?: string; identity?: { toString: () => string }; properties?: Record<string, unknown>; labels?: string[] } | undefined;
      const related = rec.related as { elementId?: string; identity?: { toString: () => string }; properties?: Record<string, unknown>; labels?: string[] } | undefined;
      const relType = (rec.relType as string) ?? 'RELATED';

      const toId = (n: typeof d) => n?.elementId ?? n?.identity?.toString?.() ?? `n-${(n?.properties as Record<string, unknown>)?.name ?? Math.random()}`;

      if (d) {
        const id = toId(d);
        if (!nodeMap.has(id)) {
          nodeMap.set(id, {
            id,
            label: ((d.properties as Record<string, unknown>)?.name as string) ?? 'Disease',
            type: d.labels?.[0] ?? 'Disease',
            properties: (d.properties as Record<string, unknown>) ?? {},
          });
        }
      }
      if (related) {
        const rid = toId(related);
        if (!nodeMap.has(rid)) {
          nodeMap.set(rid, {
            id: rid,
            label: ((related.properties as Record<string, unknown>)?.name as string) ?? 'Unknown',
            type: related.labels?.[0] ?? 'Node',
            properties: (related.properties as Record<string, unknown>) ?? {},
          });
        }
        if (d && related) {
          edges.push({ source: toId(d), target: rid, type: relType });
        }
      }
    }

    const result = { nodes: Array.from(nodeMap.values()), edges };
    if (this.redis.isEnabled()) {
      await this.redis.setex(cacheKey, 6 * 3600, JSON.stringify(result));
    }
    return result;
  }

  async healthCheck(): Promise<boolean> {
    return this.neo4j.verifyConnectivity();
  }
}
