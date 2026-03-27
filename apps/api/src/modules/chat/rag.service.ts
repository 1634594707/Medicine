import { Injectable } from '@nestjs/common';
import { GraphService, DiseaseResult, DrugBrief, DrugDetail } from '../graph/graph.service';
import { formatGraphData } from './prompts';

const SYMPTOM_KEYWORDS = ['头痛', '发烧', '咳嗽', '鼻塞', '流涕', '咽痛', '恶心', '呕吐', '腹泻', '腹痛', '乏力', '肌肉酸痛'];
const DRUG_KEYWORDS = ['布洛芬', '对乙酰氨基酚', '阿莫西林', '感冒灵', '复方'];
const DISEASE_KEYWORDS = ['感冒', '流感', '发烧', '头痛'];

export interface ExtractedEntities {
  symptoms: string[];
  drugs: string[];
  diseases: string[];
}

export interface RAGContext {
  graphText: string;
  diseases: DiseaseResult[];
  drugs: DrugBrief[];
  drugDetails?: DrugDetail[];
}

@Injectable()
export class RagService {
  constructor(private graphService: GraphService) {}

  extractEntities(question: string): ExtractedEntities {
    const symptoms: string[] = [];
    const drugs: string[] = [];
    const diseases: string[] = [];
    for (const kw of SYMPTOM_KEYWORDS) {
      if (question.includes(kw)) symptoms.push(kw);
    }
    for (const kw of DRUG_KEYWORDS) {
      if (question.includes(kw)) drugs.push(kw);
    }
    for (const kw of DISEASE_KEYWORDS) {
      if (question.includes(kw)) diseases.push(kw);
    }
    return { symptoms, drugs, diseases };
  }

  async buildContext(question: string): Promise<RAGContext> {
    const entities = this.extractEntities(question);
    let diseases: DiseaseResult[] = [];
    let drugs: DrugBrief[] = [];
    const drugDetails: DrugDetail[] = [];

    if (entities.symptoms.length) {
      const result = await this.graphService.queryBySymptoms(entities.symptoms);
      diseases = result.diseases;
      drugs = result.drugs;
    }

    for (const drugName of entities.drugs) {
      const detail = await this.graphService.queryDrugDetails(drugName);
      if (detail) {
        drugDetails.push(detail);
        if (!drugs.some((d) => d.name === detail.name)) {
          drugs.push({ name: detail.name, usage: detail.usage });
        }
      }
    }

    const graphData = {
      diseases: diseases.map((d) => ({
        name: d.name,
        description: d.description,
        drugs: d.drugs,
      })),
      drugs: drugs.length ? drugs : drugDetails.map((d) => ({
        name: d.name,
        usage: d.usage,
        description: d.description,
        sideEffects: d.sideEffects,
        precautions: d.precautions,
      })),
    };
    const graphText = formatGraphData(graphData);

    return { graphText, diseases, drugs, drugDetails: drugDetails.length ? drugDetails : undefined };
  }
}
