/**
 * 医药知识图谱 Neo4j 图模型定义
 * 节点：Disease, Drug, Symptom, Ingredient, Department
 * 关系：HAS_SYMPTOM, TREATS, CONTRAINDICATION, CONTAINS, INTERACTION, INDICATES, BELONGS_TO
 */

export const NODE_LABELS = {
  Disease: 'Disease',
  Drug: 'Drug',
  Symptom: 'Symptom',
  Ingredient: 'Ingredient',
  Department: 'Department',
} as const;

export const REL_TYPES = {
  HAS_SYMPTOM: 'HAS_SYMPTOM',
  TREATS: 'TREATS',
  CONTRAINDICATION: 'CONTRAINDICATION',
  CONTAINS: 'CONTAINS',
  INTERACTION: 'INTERACTION',
  INDICATES: 'INDICATES',
  BELONGS_TO: 'BELONGS_TO',
} as const;

export interface DiseaseNode {
  id?: string;
  name: string;
  alias?: string;
  icd_code?: string;
  description?: string;
  severity_level?: string;
  category?: string;
}

export interface DrugNode {
  id?: string;
  name: string;
  generic_name?: string;
  brand_name?: string;
  approval_number?: string;
  manufacturer?: string;
  dosage_form?: string;
  prescription_type?: string;
  description?: string;
  usage?: string;
  side_effects?: string;
  precautions?: string;
}

export interface SymptomNode {
  id?: string;
  name: string;
  description?: string;
  commonness?: number;
  category?: string;
}

export interface IngredientNode {
  id?: string;
  name: string;
  chemical_formula?: string;
  description?: string;
}

export interface DepartmentNode {
  id?: string;
  name: string;
  description?: string;
}
