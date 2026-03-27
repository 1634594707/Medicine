**项目名称：** 医药智能知识图谱平台  
**设计日期：** 2026-02-07  
**版本：** v1.0  
**设计者：** 小跃 AI Assistant

---

## 一、项目概述

### 1.1 项目目标

构建一个面向患者和医生的医药智能知识图谱平台，通过 AI 对话、知识图谱可视化和智能搜索，为用户提供专业、可靠的医药知识服务。

### 1.2 目标用户

- **主要用户：** 患者/普通用户 - 查询疾病信息、药品信息、获取用药指导
- **次要用户：** 医生 - 添加维护药品信息、审核 AI 回答、回答患者问题

### 1.3 核心价值

- 患者获得基于权威知识图谱的智能医药咨询
- 医生参与知识库建设，提升平台专业性
- AI + 人工审核双重保障，确保信息准确安全

### 1.4 技术栈

- **后端：** NestJS + TypeScript（模块化、类型安全、AI 工具友好）
- **前端：** Next.js 14 (App Router) + React Server Components + shadcn/ui
- **数据库：** Neo4j (知识图谱) + PostgreSQL (业务数据) + Redis (缓存)
- **AI：** DeepSeek API / Kimi API，Vercel AI SDK 流式支持
- **部署：** Docker + Kubernetes，Monorepo (Turborepo)

---

## 二、整体架构设计

### 2.1 系统分层架构

```
┌─────────────────────────────────────────────────────────┐
│                      前端层                              │
│  ┌──────────────────┐      ┌──────────────────┐        │
│  │   患者端 Web      │      │   医生后台 Web    │        │
│  │ (AI对话/图谱/搜索)│      │ (管理/审核/统计)  │        │
│  └──────────────────┘      └──────────────────┘        │
└─────────────────────────────────────────────────────────┘
                            ↓ ↑ HTTP/WebSocket
┌─────────────────────────────────────────────────────────┐
│                    后端 API 层                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ 用户认证服务  │  │ AI 对话服务   │  │ 图谱查询服务 │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ 搜索服务      │  │ 医生管理服务  │  │ 审核服务     │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                            ↓ ↑
┌─────────────────────────────────────────────────────────┐
│                      数据层                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ Neo4j        │  │ MySQL/       │  │ Redis        │  │
│  │ (知识图谱)    │  │ PostgreSQL   │  │ (缓存)       │  │
│  │              │  │ (业务数据)    │  │              │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────────────────────────────┘
                            ↓ ↑
┌─────────────────────────────────────────────────────────┐
│                    外部服务层                            │
│  ┌──────────────┐  ┌──────────────┐                    │
│  │ DeepSeek API │  │ Kimi API     │                    │
│  └──────────────┘  └──────────────┘                    │
└─────────────────────────────────────────────────────────┘
```

### 2.2 数据库职责划分

**Neo4j 图数据库：**
- 存储疾病-药品-症状的知识图谱关系
- 支持复杂关系查询和图遍历
- 实现智能推荐和关联分析

**PostgreSQL：**
- 用户信息（患者、医生账号）
- 对话历史记录
- 审核记录和操作日志
- 权限管理数据
- 使用 TypeORM + Prisma 风格 migrations

**Redis：**
- 热门查询结果缓存
- 用户会话管理
- API 访问频率限制
- 实时统计数据

---

## 三、知识图谱设计

### 3.1 核心实体（节点）

**疾病（Disease）**
```
属性：
- id: 唯一标识
- name: 疾病名称
- alias: 别名
- icd_code: ICD-10 编码
- description: 疾病描述
- severity_level: 严重程度 (轻度/中度/重度)
- category: 疾病分类
- created_by: 创建者（医生ID）
- created_at: 创建时间
- updated_at: 更新时间
```

**药品（Drug）**
```
属性：
- id: 唯一标识
- name: 药品名称
- generic_name: 通用名
- brand_name: 商品名
- approval_number: 批准文号
- manufacturer: 生产厂家
- dosage_form: 剂型（片剂/胶囊/注射液等）
- prescription_type: 处方类型（OTC/处方药）
- description: 药品描述
- usage: 用法用量
- side_effects: 不良反应
- precautions: 注意事项
- created_by: 创建者（医生ID）
- created_at: 创建时间
```

**症状（Symptom）**
```
属性：
- id: 唯一标识
- name: 症状名称
- description: 症状描述
- commonness: 常见程度 (1-10)
- category: 症状分类（呼吸系统/消化系统等）
```

**成分（Ingredient）**
```
属性：
- id: 唯一标识
- name: 成分名称
- chemical_formula: 化学式
- description: 成分描述
```

**科室（Department）**
```
属性：
- id: 唯一标识
- name: 科室名称
- description: 科室描述
```

### 3.2 核心关系（边）

**疾病相关关系：**
- `(Disease)-[HAS_SYMPTOM {frequency, severity}]->(Symptom)`
  - frequency: 出现频率 (常见/偶见/罕见)
  - severity: 严重程度 (1-10)
  
- `(Disease)-[BELONGS_TO]->(Department)`

**药品相关关系：**
- `(Drug)-[TREATS {priority, dosage, duration}]->(Disease)`
  - priority: 推荐优先级 (1-10)
  - dosage: 推荐剂量
  - duration: 疗程

- `(Drug)-[CONTAINS {amount, unit}]->(Ingredient)`
  - amount: 含量
  - unit: 单位（mg/g等）

- `(Drug)-[CONTRAINDICATION {reason, severity}]->(Disease)`
  - reason: 禁忌原因
  - severity: 严重程度

- `(Drug)-[INTERACTION {type, severity, description}]->(Drug)`
  - type: 相互作用类型
  - severity: 严重程度
  - description: 详细描述

**症状相关关系：**
- `(Symptom)-[INDICATES {strength}]->(Disease)`
  - strength: 指示强度 (1-10)

### 3.3 典型查询场景

**场景1：症状 → 疾病 → 药品**
```cypher
// 患者输入症状，查找可能疾病和治疗药品
MATCH (s:Symptom)-[:INDICATES]->(d:Disease)<-[:TREATS]-(drug:Drug)
WHERE s.name IN ['头痛', '发烧']
WITH d, collect(DISTINCT drug) as drugs, count(DISTINCT s) as match_count
ORDER BY match_count DESC
RETURN d.name, d.description, drugs[0..5]
LIMIT 5
```

**场景2：药品详情查询**
```cypher
// 查询药品的完整信息和关联关系
MATCH (drug:Drug {name: '布洛芬'})
OPTIONAL MATCH (drug)-[t:TREATS]->(d:Disease)
OPTIONAL MATCH (drug)-[:CONTRAINDICATION]->(ci:Disease)
OPTIONAL MATCH (drug)-[:CONTAINS]->(ing:Ingredient)
OPTIONAL MATCH (drug)-[:INTERACTION]->(other:Drug)
RETURN drug,
       collect(DISTINCT {disease: d, priority: t.priority}) as treats,
       collect(DISTINCT ci) as contraindications,
       collect(DISTINCT ing) as ingredients,
       collect(DISTINCT other) as interactions
```

**场景3：疾病知识网络**
```cypher
// 展示疾病的完整知识网络
MATCH (d:Disease {name: '感冒'})-[r]-(related)
RETURN d, r, related
LIMIT 50
```

---

## 四、AI 对话服务设计

### 4.1 RAG 架构（检索增强生成）

**核心理念：** AI 回答基于知识图谱的真实数据，而非自身知识，避免幻觉和错误信息。

**工作流程：**

```
患者提问
    ↓
[1] 意图识别与实体提取
    - 识别问题类型（症状查询/药品查询/用药指导）
    - 提取关键实体（症状名/药品名/疾病名）
    ↓
[2] 知识图谱检索
    - 根据实体在 Neo4j 中查询相关数据
    - 提取疾病、药品、关系等结构化信息
    ↓
[3] 上下文构建
    - 组装系统 Prompt（角色定义、约束规则）
    - 注入图谱检索数据
    - 添加用户问题
    ↓
[4] AI API 调用
    - 智能路由选择 DeepSeek/Kimi
    - 发送完整 Prompt
    - 获取生成结果
    ↓
[5] 后处理
    - 添加免责声明
    - 提取关联实体（用于推荐）
    - 风险评估（是否需要人工审核）
    ↓
[6] 返回结果
    - AI 回答文本
    - 关联推荐卡片
    - 图谱可视化数据
```

### 4.2 Prompt 工程

**系统 Prompt 模板：**
```
你是专业的医药知识助手，严格遵守以下规则：

【角色定位】
- 你是医药知识参考工具，不是诊断工具
- 仅提供基于知识图谱的客观信息
- 不做任何疾病诊断

【回答规则】
1. 仅基于提供的【知识图谱数据】回答，不使用训练数据中的医疗知识
2. 使用"可能"、"建议"等不确定词汇，避免诊断性语言
3. 必须在回答结尾添加就医建议
4. 用通俗易懂的语言，避免过多专业术语
5. 如果图谱数据不足以回答问题，诚实告知用户

【禁止行为】
- 禁止诊断疾病（不能说"您得了XX病"）
- 禁止推荐图谱中不存在的药品
- 禁止提供手术、处方药等高风险建议
- 禁止替代医生的专业判断
```

**用户 Prompt 模板：**
```
【知识图谱数据】
可能疾病：
- 普通感冒：由病毒感染引起的上呼吸道感染，常见症状包括头痛、发烧、鼻塞等
- 流行性感冒：由流感病毒引起，症状较重

推荐药品：
1. 布洛芬
   - 适应症：退烧、止痛
   - 用法用量：成人每次 0.2-0.4g，每日 3-4 次
   - 禁忌：孕妇、肝功能不全者慎用
   
2. 对乙酰氨基酚
   - 适应症：解热镇痛
   - 用法用量：成人每次 0.5g，每日 3-4 次
   - 禁忌：肝肾功能不全者慎用

【患者问题】
我头痛发烧，能吃什么药？

【回答要求】
1. 基于上述数据，用通俗语言回答
2. 包含：可能原因、推荐药品、用法用量、注意事项
3. 结尾必须添加：⚠️ 以上仅供参考，建议及时就医确诊
```

### 4.3 AI API 智能路由

**DeepSeek API：**
- **优点：** 成本低（约 ¥0.001/千tokens），响应快
- **适用场景：** 日常简单咨询、常见疾病查询

**Kimi API：**
- **优点：** 上下文超长（20万字），理解复杂病历能力强
- **适用场景：** 复杂用药咨询、体检报告分析、多轮深度对话

**智能路由策略：**
```python
def select_ai_model(question, context_length):
    # 策略1：问题长度
    if len(question) > 200:
        return "kimi"
    
    # 策略2：关键词检测
    complex_keywords = ["报告", "检查结果", "多种药物", "复杂病史"]
    if any(kw in question for kw in complex_keywords):
        return "kimi"
    
    # 策略3：上下文长度
    if context_length > 5000:
        return "kimi"
    
    # 默认使用 DeepSeek（省钱）
    return "deepseek"
```

### 4.4 安全机制

**输入过滤：**
- 检测危险问题（自杀、自残等）→ 拒绝回答，推荐心理热线
- 检测超出范围问题（手术、处方药等）→ 提示仅提供基础知识
- 敏感词过滤

**输出审查：**
- 检测诊断性语言（"您得了XX病"）→ 自动修正为"可能是"
- 检测是否缺少免责声明 → 自动添加
- 检测推荐的药品是否在图谱中 → 不存在则标记异常

**风险评估与审核队列：**
```python
def assess_risk(question, answer, graph_data):
    risk_score = 0
    
    # 涉及严重疾病
    serious_diseases = ["癌症", "心脏病", "脑梗", "糖尿病"]
    if any(d in question or d in answer for d in serious_diseases):
        risk_score += 3
    
    # AI 置信度低
    if ai_confidence < 0.7:
        risk_score += 2
    
    # 图谱数据不足
    if len(graph_data) < 3:
        risk_score += 2
    
    # 患者追问多次
    if conversation_rounds > 5:
        risk_score += 1
    
    # 高风险进入审核队列
    if risk_score >= 4:
        add_to_audit_queue(conversation_id)
    
    return risk_score
```

**法律保护：**
- 每次回答自动添加免责声明
- 用户首次使用需同意服务协议
- 明确标注"非诊疗工具"

---

## 五、数据库设计

### 5.1 Neo4j 图数据库

**索引创建：**
```cypher
// 提升查询性能
CREATE INDEX disease_name_index FOR (d:Disease) ON (d.name);
CREATE INDEX drug_name_index FOR (dr:Drug) ON (dr.name);
CREATE INDEX symptom_name_index FOR (s:Symptom) ON (s.name);
CREATE INDEX ingredient_name_index FOR (i:Ingredient) ON (i.name);
```

**约束创建：**
```cypher
// 确保数据唯一性
CREATE CONSTRAINT disease_id_unique FOR (d:Disease) REQUIRE d.id IS UNIQUE;
CREATE CONSTRAINT drug_id_unique FOR (dr:Drug) REQUIRE dr.id IS UNIQUE;
```

### 5.2 PostgreSQL 关系数据库

**用户表（users）**
```sql
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('patient', 'doctor', 'admin')),
    email VARCHAR(100) UNIQUE,
    phone VARCHAR(20),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'banned')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
```

**医生信息表（doctor_profiles）**
```sql
CREATE TABLE doctor_profiles (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    real_name VARCHAR(50) NOT NULL,
    license_number VARCHAR(50) UNIQUE NOT NULL,  -- 医师资格证号
    hospital VARCHAR(100),
    department VARCHAR(50),
    title VARCHAR(50),  -- 职称
    level VARCHAR(20) DEFAULT 'junior' CHECK (level IN ('junior', 'senior', 'expert')),
    certification_status VARCHAR(20) DEFAULT 'pending' CHECK (certification_status IN ('pending', 'approved', 'rejected')),
    certification_docs JSON,  -- 资质证件（加密存储）
    approved_at TIMESTAMPTZ,
    approved_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE INDEX idx_doctor_profiles_user_id ON doctor_profiles(user_id);
```

**对话历史表（conversations）**
```sql
CREATE TABLE conversations (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    session_id VARCHAR(100),  -- 会话ID（多轮对话）
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    intent_type VARCHAR(50),  -- 意图类型
    graph_data JSON,  -- 使用的图谱数据
    ai_model VARCHAR(20),  -- 使用的AI模型
    ai_confidence DECIMAL(3,2),  -- AI置信度
    risk_score INT DEFAULT 0,
    review_status VARCHAR(20) DEFAULT 'pending' CHECK (review_status IN ('pending', 'approved', 'corrected', 'flagged')),
    user_feedback VARCHAR(20) DEFAULT 'none' CHECK (user_feedback IN ('positive', 'negative', 'none')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE INDEX idx_conversations_user_id ON conversations(user_id);
CREATE INDEX idx_conversations_session_id ON conversations(session_id);
CREATE INDEX idx_conversations_review_status ON conversations(review_status);
CREATE INDEX idx_conversations_created_at ON conversations(created_at);
```

**医生审核表（doctor_reviews）**
```sql
CREATE TABLE doctor_reviews (
    id BIGSERIAL PRIMARY KEY,
    conversation_id BIGINT NOT NULL,
    doctor_id BIGINT NOT NULL,
    review_result VARCHAR(20) NOT NULL CHECK (review_result IN ('approved', 'corrected', 'replied', 'flagged')),
    corrected_answer TEXT,  -- 修正后的答案
    doctor_reply TEXT,  -- 医生直接回复
    feedback TEXT,  -- 审核意见
    quality_score INT,  -- 质量评分 1-5
    reviewed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_id) REFERENCES conversations(id),
    FOREIGN KEY (doctor_id) REFERENCES users(id)
);
CREATE INDEX idx_doctor_reviews_conversation_id ON doctor_reviews(conversation_id);
CREATE INDEX idx_doctor_reviews_doctor_id ON doctor_reviews(doctor_id);
```

**药品提交审核表（drug_submissions）**
```sql
CREATE TABLE drug_submissions (
    id BIGSERIAL PRIMARY KEY,
    doctor_id BIGINT NOT NULL,
    drug_data JSON NOT NULL,  -- 药品完整数据
    submission_type VARCHAR(20) NOT NULL CHECK (submission_type IN ('create', 'update', 'delete')),
    target_drug_id VARCHAR(50),  -- 目标药品ID（更新/删除时）
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewer_id BIGINT,
    review_comment TEXT,
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMPTZ,
    FOREIGN KEY (doctor_id) REFERENCES users(id),
    FOREIGN KEY (reviewer_id) REFERENCES users(id)
);
CREATE INDEX idx_drug_submissions_doctor_id ON drug_submissions(doctor_id);
CREATE INDEX idx_drug_submissions_status ON drug_submissions(status);
```

**操作日志表（audit_logs）**
```sql
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    action VARCHAR(50) NOT NULL,  -- 操作类型
    resource_type VARCHAR(50),  -- 资源类型（drug/disease/conversation）
    resource_id VARCHAR(100),  -- 资源ID
    details JSON,  -- 操作详情
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
```

**系统配置表（system_configs）**
```sql
CREATE TABLE system_configs (
    id SERIAL PRIMARY KEY,
    config_key VARCHAR(100) UNIQUE NOT NULL,
    config_value TEXT,
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_system_configs_config_key ON system_configs(config_key);

-- 示例配置
INSERT INTO system_configs (config_key, config_value, description) VALUES
('ai_default_model', 'deepseek', '默认AI模型'),
('ai_risk_threshold', '4', '进入审核队列的风险阈值'),
('max_conversation_rounds', '10', '单次会话最大轮数');
```

### 5.3 Redis 缓存设计

**缓存键命名规范：**
```
# 热门药品信息
drug:info:{drug_id}  TTL: 1小时

# 热门疾病信息
disease:info:{disease_id}  TTL: 1小时

# 图谱查询结果
graph:query:{query_hash}  TTL: 6小时

# 用户会话
session:{session_id}  TTL: 30分钟

# API 访问频率限制
ratelimit:{user_id}:{endpoint}  TTL: 1分钟

# 实时统计
stats:daily:{date}  TTL: 24小时
```

**缓存策略：**
- **Cache-Aside：** 查询时先查缓存，未命中再查数据库
- **Write-Through：** 更新数据时同时更新缓存
- **缓存预热：** 系统启动时加载热门数据

---

## 六、患者端功能设计

### 6.1 AI 对话界面

**功能特性：**
- 聊天窗口（类似微信/ChatGPT）
- 支持多轮对话，上下文连贯
- 快捷问题按钮（"感冒用药"、"头痛怎么办"等）
- 历史对话记录查看
- 语音输入（可选，方便老年用户）
- 回答评价（👍👎），差评进入医生审核

**交互流程：**
1. 用户输入问题或点击快捷按钮
2. 显示"AI 思考中..."加载动画
3. 流式返回 AI 回答（逐字显示）
4. 显示关联推荐卡片（相关疾病/药品）
5. 用户可继续追问或评价回答

**关联推荐：**
- 回答中提到的疾病/药品自动生成卡片
- 点击卡片可跳转到详情页或图谱可视化
- 显示"相关问题"推荐

### 6.2 知识图谱可视化

**可视化技术：**
- **推荐：** ECharts Graph（简单易用，性能好）
- **备选：** D3.js（灵活但复杂）/ Cytoscape.js（专业图谱库）

**展示方式：**
- **力导向图：** 节点自动布局，关系清晰
- **节点样式：**
  - 疾病：红色圆形
  - 药品：蓝色方形
  - 症状：黄色三角形
  - 成分：绿色菱形
- **连线样式：**
  - 粗细表示关联强度
  - 颜色区分关系类型（治疗/禁忌/包含等）
  - 虚线表示弱关联

**交互操作：**
- 点击节点：展开更多关联（二级、三级节点）
- 悬停显示：详细信息卡片
- 缩放拖拽：探索复杂关系网络
- 筛选器：按关系类型筛选显示
- 导出图片：保存当前图谱

**典型场景：**
- 查看"感冒"：显示症状、多种治疗药品、相关科室
- 查看"布洛芬"：显示适应症、禁忌症、药物相互作用
- 探索"头痛"：发现可能疾病和治疗方案

### 6.3 搜索功能

**搜索类型：**
- **综合搜索：** 同时搜索疾病、药品、症状
- **分类搜索：** 按类别独立搜索
- **智能联想：** 输入时自动补全（基于 Redis）

**搜索结果页：**
- **列表展示：** 药品/疾病卡片，包含关键信息
- **筛选器：**
  - 按类别筛选（疾病分类、药品类型）
  - 按严重程度排序
  - 按常用度排序
- **快速操作：**
  - 一键进入图谱可视化
  - 一键向 AI 咨询
  - 收藏到个人中心

**高级搜索（可选）：**
- 多条件组合搜索
- 按成分搜索药品
- 按症状组合搜索疾病

### 6.4 个人中心

**功能模块：**

**咨询历史：**
- 按时间倒序显示所有对话
- 支持搜索和筛选
- 查看完整对话上下文
- 查看医生审核/回复（如有）

**收藏夹：**
- 收藏常用药品/疾病
- 分类管理收藏
- 快速访问

**用药提醒（可选）：**
- 设置吃药闹钟
- 记录用药记录
- 用药日历

**账号设置：**
- 修改密码
- 绑定邮箱/手机
- 隐私设置（对话记录是否公开）
- 通知设置

---

## 七、医生后台设计（完整版）

### 7.1 药品管理模块

**添加药品功能：**

**基本信息录入：**
- 药品名称、通用名、商品名、英文名
- 批准文号、生产厂家、规格
- 剂型（下拉选择：片剂/胶囊/注射液等）
- 处方类型（OTC/处方药）
- 药品图片上传（支持多张）

**成分与药理：**
- 活性成分（支持添加多个）+ 含量
- 辅料信息
- 药理作用描述（富文本编辑器）
- 药代动力学信息

**临床信息：**
- 适应症（多选疾病 + 自定义输入）
- 用法用量（分成人/儿童/老年人）
- 疗程建议
- 不良反应（列表形式）
- 禁忌症（疾病禁忌 + 人群禁忌）
- 注意事项
- 药物相互作用（选择冲突药品 + 描述）
- 特殊人群用药（孕妇/哺乳期/儿童/老年人）

**关系建立：**
- 疾病关联：选择治疗的疾病，设置优先级（1-10）
- 症状关联：标记可缓解的症状
- 成分关联：自动或手动关联成分库
- 替代药品：推荐同类药品

**审核流程：**
- 保存为草稿（可随时编辑）
- 提交审核 → 状态变为"待审核"
- 高级医生/药师审核
- 审核通过 → 发布到知识图谱
- 审核驳回 → 返回修改，附带审核意见

**药品管理功能：**
- **列表视图：**
  - 表格/卡片视图切换
  - 状态筛选（草稿/待审核/已发布/已驳回）
  - 搜索：按名称、成分、厂家
  - 排序：按创建时间、更新时间
  - 批量操作：批量提交审核、批量导出
  
- **编辑历史：**
  - 查看药品所有修改记录
  - 版本对比（对比不同版本差异）
  - 回滚到历史版本
  
- **删除/下架：**
  - 软删除（保留历史记录）
  - 需填写删除原因
  - 高级权限才能永久删除

**批量导入功能：**
- 下载 Excel 模板
- 填写药品数据
- 上传文件
- 数据校验（格式、必填项、重复检查）
- 错误提示与修正
- 预览后确认导入

### 7.2 疾病管理模块

**添加疾病功能：**

**基本信息：**
- 疾病名称、别名、英文名
- ICD-10 编码（自动联想）
- 疾病分类（传染病/慢性病/急症等）
- 严重程度（轻度/中度/重度）
- 所属科室（多选）

**临床信息：**
- 疾病描述（病因、病理）
- 典型症状（关联症状库，设置常见度）
- 并发症
- 诊断标准
- 治疗方案（药物治疗 + 非药物治疗）
- 预后情况
- 预防措施

**关系建立：**
- 症状关联：选择症状，设置出现频率
- 治疗药品：关联药品，设置推荐等级
- 相关疾病：并发症、鉴别诊断疾病

**疾病管理：**
- 列表、编辑、审核流程（同药品）
- 按科室、严重程度筛选
- 疾病知识库完善度评分（自动计算）

### 7.3 症状管理模块

**症状库管理：**
- 添加症状：名称、描述、常见程度
- 症状分类：按系统分类（呼吸系统/消化系统等）
- 关联疾病：标记可能的疾病
- 症状组合：常见症状组合模式（如"发热+咳嗽"）

### 7.4 对话审核模块（完整版）

**审核队列管理：**

**多维度筛选：**
- 风险等级（高/中/低）
- 审核状态（待审核/已审核/已回复）
- 时间范围（今天/本周/本月/自定义）
- 疾病类型（按科室筛选）
- 患者反馈（差评优先显示）
- AI 模型（DeepSeek/Kimi）

**对话详情页：**
- 完整对话历史（多轮对话展示）
- AI 使用的图谱数据来源（高亮显示）
- AI 置信度评分
- 风险评估详情
- 患者基本信息（脱敏处理）
- 相似历史案例推荐

**审核操作：**

**质量评估：**
- 准确性评分（1-5星）
- 完整性评分（1-5星）
- 安全性评分（1-5星）
- 标签分类（优质/合格/需改进/危险）

**处理方式：**
- ✅ **通过：** 标记为优质案例，加入训练集
- 📝 **修正：** 编辑 AI 回答，推送给患者（附带"医生已修正"标识）
- 💬 **直接回复：** 医生亲自回答患者
- ⚠️ **预警：** 标记危险回答，触发系统优化，通知技术团队
- 🗑️ **删除：** 删除不当回答（需填写原因）

**批量审核：**
- 批量标记为"已审核"
- 批量分配给其他医生
- 审核任务自动分配（按科室匹配）

**审核统计：**
- 我的审核数量（今日/本周/本月）
- 审核质量评分
- 患者满意度统计

### 7.5 知识图谱可视化与编辑

**图谱浏览器：**
- 完整知识图谱可视化（支持大规模数据）
- 搜索定位节点
- 查看节点详情和所有关系
- 发现孤立节点（缺少关联的数据）
- 关系强度热力图
- 按科室/类别筛选显示

**图谱编辑器：**
- **可视化添加关系：**
  - 拖拽连线建立关系
  - 选择关系类型
  - 设置关系属性（权重、优先级等）
  
- **批量关系编辑：**
  - 批量添加/删除关系
  - 批量修改关系属性
  
- **关系权重调整：**
  - 滑块调整权重
  - 实时预览效果
  
- **删除错误关系：**
  - 标记错误关系
  - 需填写删除原因
  
- **图谱质量检查：**
  - 缺失关系提示（如药品无适应症）
  - 矛盾关系检测（如药品既治疗又禁忌同一疾病）
  - 孤立节点提醒
  - 数据完整度评分

### 7.6 患者问答互动模块

**问答广场：**
- 查看所有患者公开提问
- 医生主动回答（获得积分/声望）
- 问题分类、标签
- 热门问题排行
- 未回答问题优先显示

**我的回答：**
- 查看我回答过的问题
- 患者追问提醒
- 患者感谢/好评统计
- 回答被采纳数量

**专家咨询（可选）：**
- 患者付费向指定医生提问
- 医生设置咨询价格和响应时间
- 收益统计与提现

### 7.7 数据统计与分析

**个人统计：**
- **贡献数据量：**
  - 添加药品数量
  - 添加疾病数量
  - 添加关系数量
  
- **审核工作量：**
  - 审核对话数量
  - 回答问题数量
  - 平均响应时间
  
- **质量评分：**
  - 审核准确率
  - 患者好评率
  - 数据质量评分
  
- **积分与排名：**
  - 总积分
  - 本月排名
  - 贡献榜

**平台统计（高级医生/管理员）：**
- **知识图谱规模：**
  - 节点数量（疾病/药品/症状）
  - 关系数量
  - 增长趋势图
  
- **数据质量：**
  - 完整度评分
  - 准确率评估
  - 待完善数据列表
  
- **用户活跃度：**
  - 日活用户（DAU）
  - 月活用户（MAU）
  - 咨询量趋势
  
- **AI 性能：**
  - 准确率趋势
  - 需审核率趋势
  - 患者满意度
  
- **热门数据：**
  - 热门疾病排行
  - 热门药品排行
  - 热门问题排行
  
- **科室数据分布：**
  - 各科室数据量
  - 各科室咨询量

**数据导出：**
- 导出统计报表（Excel/PDF）
- 自定义报表生成
- 定时报表邮件推送

### 7.8 审核与权限管理

**医生分级：**

**初级医生：**
- 可添加药品（需审核）
- 可添加疾病（需审核）
- 可审核低风险对话（风险评分 < 3）
- 可回答患者问题
- 查看个人统计

**高级医生/药师：**
- 初级医生所有权限
- 可审核药品/疾病提交
- 可审核所有风险等级对话
- 可编辑知识图谱
- 可查看平台统计
- 可培训初级医生

**专家/学科带头人：**
- 高级医生所有权限
- 可制定审核标准
- 可优化 AI Prompt
- 可管理医生权限
- 可访问所有数据

**医生认证流程：**
1. **注册提交：**
   - 填写个人信息
   - 上传医师资格证、执业证
   - 上传工作证明
   
2. **管理员审核：**
   - 验证资质真实性（对接医师资格查询系统）
   - 核实医院信息
   - 视频面试（可选）
   
3. **分配权限：**
   - 根据职称分配等级
   - 设置初始权限
   
4. **定期复审：**
   - 每年重新验证资质
   - 更新执业信息

**操作审计：**
- 所有操作记录日志（audit_logs 表）
- 敏感操作需二次确认（删除、批量修改）
- 异常操作告警（如短时间大量删除）
- 日志永久保留，支持追溯

### 7.9 协作与沟通

**医生社区：**
- 内部论坛：讨论疑难案例
- 知识分享：发布专业文章
- 案例讨论：多学科会诊
- 学习资源：医学文献、指南

**消息通知：**
- 审核任务提醒
- 患者追问提醒
- 系统公告
- 站内信
- 邮件/短信通知（可选）

**团队协作：**
- 创建医生小组（按科室/医院）
- 任务分配与协作
- 共同维护专科知识库
- 小组内部讨论

### 7.10 AI 训练与优化

**反馈收集：**
- 收集审核修正数据
- 标注优质/不良案例
- 患者满意度数据
- AI 常见错误类型

**模型优化建议：**
- 查看 AI 常见错误分类
- 提交 Prompt 优化建议
- 测试新版本 AI 回答
- 对比不同版本效果

**知识库优化：**
- 发现知识缺口（AI 无法回答的高频问题）
- 推荐需补充的药品/疾病
- 关系完善建议
- 数据质量改进建议

---

## 八、技术实现方案

> **说明：** 本平台实际实现采用 **NestJS + Next.js 14** 技术栈（见 README），Monorepo 结构为 `apps/api`、`apps/web`、`apps/doctor-portal`。以下 8.1～8.4 为业务逻辑参考，Python 示例可等价位实现为 TypeScript/NestJS 服务。

### 8.1 后端技术栈（实现：NestJS + TypeScript）

**框架选择：NestJS**
- 模块化架构（Controller → Service → Repository），便于 AI 工具与团队协作
- TypeScript 严格类型，Swagger 自动文档，内置 JWT、Guard、Interceptor
- 项目结构见 README：`apps/api/src/modules/{auth,chat,graph,drugs,audit}`，数据库为 PostgreSQL + TypeORM migrations。

### 8.2 AI 服务实现（逻辑参考，实现为 NestJS 服务）

**AI 客户端封装：**
```python
# app/utils/ai_client.py
import httpx
from typing import Dict, List
from app.config import settings

class AIClient:
    def __init__(self):
        self.deepseek_key = settings.DEEPSEEK_API_KEY
        self.deepseek_url = "https://api.deepseek.com/v1/chat/completions"
        self.kimi_key = settings.KIMI_API_KEY
        self.kimi_url = "https://api.moonshot.cn/v1/chat/completions"
    
    async def call_deepseek(self, messages: List[Dict]) -> str:
        """调用 DeepSeek API"""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                self.deepseek_url,
                headers={"Authorization": f"Bearer {self.deepseek_key}"},
                json={
                    "model": "deepseek-chat",
                    "messages": messages,
                    "temperature": 0.7,
                    "max_tokens": 2000
                },
                timeout=30.0
            )
            result = response.json()
            return result["choices"][0]["message"]["content"]
    
    async def call_kimi(self, messages: List[Dict]) -> str:
        """调用 Kimi API"""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                self.kimi_url,
                headers={"Authorization": f"Bearer {self.kimi_key}"},
                json={
                    "model": "moonshot-v1-8k",
                    "messages": messages,
                    "temperature": 0.7,
                    "max_tokens": 2000
                },
                timeout=30.0
            )
            result = response.json()
            return result["choices"][0]["message"]["content"]
    
    def smart_route(self, question: str, context_length: int = 0) -> str:
        """智能路由选择模型"""
        # 复杂问题用 Kimi
        if len(question) > 200:
            return "kimi"
        
        complex_keywords = ["报告", "检查结果", "多种药物", "复杂病史"]
        if any(kw in question for kw in complex_keywords):
            return "kimi"
        
        if context_length > 5000:
            return "kimi"
        
        # 默认用 DeepSeek
        return "deepseek"
    
    async def chat(self, question: str, graph_data: Dict, model: str = None) -> str:
        """统一对话接口"""
        if model is None:
            model = self.smart_route(question)
        
        # 构建 Prompt
        messages = self._build_messages(question, graph_data)
        
        # 调用对应模型
        if model == "kimi":
            return await self.call_kimi(messages)
        else:
            return await self.call_deepseek(messages)
    
    def _build_messages(self, question: str, graph_data: Dict) -> List[Dict]:
        """构建消息列表"""
        system_prompt = """你是专业的医药知识助手，严格遵守以下规则：
1. 仅基于提供的知识图谱数据回答
2. 使用"可能"、"建议"等不确定词汇
3. 必须添加就医建议
4. 用通俗易懂的语言
5. 如果数据不足，诚实告知"""
        
        # 格式化图谱数据
        graph_text = self._format_graph_data(graph_data)
        
        user_prompt = f"""【知识图谱数据】
{graph_text}

【患者问题】
{question}

【回答要求】
基于上述数据回答，结尾添加：⚠️ 以上仅供参考，请及时就医确诊"""
        
        return [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ]
    
    def _format_graph_data(self, graph_data: Dict) -> str:
        """格式化图谱数据为文本"""
        text_parts = []
        
        if "diseases" in graph_data:
            text_parts.append("可能疾病：")
            for disease in graph_data["diseases"]:
                text_parts.append(f"- {disease['name']}：{disease.get('description', '')}")
        
        if "drugs" in graph_data:
            text_parts.append("\n推荐药品：")
            for drug in graph_data["drugs"]:
                text_parts.append(f"- {drug['name']}")
                text_parts.append(f"  适应症：{drug.get('indications', '')}")
                text_parts.append(f"  用法用量：{drug.get('usage', '')}")
                if drug.get('contraindications'):
                    text_parts.append(f"  禁忌：{drug['contraindications']}")
        
        return "\n".join(text_parts)
```

**AI 对话服务：**
```python
# app/services/ai_service.py
from typing import Dict, Tuple
from app.utils.ai_client import AIClient
from app.services.graph_service import GraphService
from app.db.redis_client import redis_client
import hashlib
import json

class AIService:
    def __init__(self):
        self.ai_client = AIClient()
        self.graph_service = GraphService()
    
    async def answer_question(
        self, 
        user_id: int, 
        question: str, 
        session_id: str = None
    ) -> Dict:
        """回答患者问题"""
        
        # 1. 提取实体
        entities = await self._extract_entities(question)
        
        # 2. 查询知识图谱
        graph_data = await self.graph_service.query_by_entities(entities)
        
        # 3. 检查缓存
        cache_key = self._generate_cache_key(question, graph_data)
        cached_answer = await redis_client.get(cache_key)
        if cached_answer:
            return json.loads(cached_answer)
        
        # 4. 调用 AI
        answer = await self.ai_client.chat(question, graph_data)
        
        # 5. 后处理
        final_answer = self._post_process(answer)
        
        # 6. 风险评估
        risk_score = self._assess_risk(question, final_answer, graph_data)
        
        # 7. 提取关联实体（用于推荐）
        related_entities = self._extract_related_entities(graph_data)
        
        # 8. 保存对话记录（异步任务）
        # await self._save_conversation(...)
        
        # 9. 缓存结果
        result = {
            "answer": final_answer,
            "related_entities": related_entities,
            "risk_score": risk_score,
            "graph_data": graph_data
        }
        await redis_client.setex(cache_key, 3600, json.dumps(result))
        
        return result
    
    async def _extract_entities(self, question: str) -> Dict:
        """提取关键实体（简化版，可用 NER 模型）"""
        # 这里简化处理，实际可用 NLP 模型
        entities = {
            "symptoms": [],
            "drugs": [],
            "diseases": []
        }
        
        # 简单关键词匹配（实际应用中用 NER）
        symptom_keywords = ["头痛", "发烧", "咳嗽", "恶心"]
        for kw in symptom_keywords:
            if kw in question:
                entities["symptoms"].append(kw)
        
        return entities
    
    def _post_process(self, answer: str) -> str:
        """后处理 AI 回答"""
        # 检查是否包含免责声明
        if "仅供参考" not in answer and "就医" not in answer:
            answer += "\n\n⚠️ 以上仅供参考，请及时就医确诊。"
        
        # 替换诊断性语言
        answer = answer.replace("您得了", "可能是")
        answer = answer.replace("确诊为", "可能是")
        
        return answer
    
    def _assess_risk(self, question: str, answer: str, graph_data: Dict) -> int:
        """风险评估"""
        risk_score = 0
        
        # 严重疾病
        serious_diseases = ["癌症", "心脏病", "脑梗", "糖尿病"]
        if any(d in question or d in answer for d in serious_diseases):
            risk_score += 3
        
        # 图谱数据不足
        if len(graph_data.get("drugs", [])) < 2:
            risk_score += 2
        
        return risk_score
    
    def _generate_cache_key(self, question: str, graph_data: Dict) -> str:
        """生成缓存键"""
        content = question + json.dumps(graph_data, sort_keys=True)
        return f"ai:answer:{hashlib.md5(content.encode()).hexdigest()}"
    
    def _extract_related_entities(self, graph_data: Dict) -> Dict:
        """提取关联实体用于推荐"""
        return {
            "diseases": graph_data.get("diseases", [])[:3],
            "drugs": graph_data.get("drugs", [])[:5]
        }
```

### 8.3 知识图谱查询服务

**图谱服务实现：**
```python
# app/services/graph_service.py
from neo4j import AsyncGraphDatabase
from typing import Dict, List
from app.config import settings

class GraphService:
    def __init__(self):
        self.driver = AsyncGraphDatabase.driver(
            settings.NEO4J_URI,
            auth=(settings.NEO4J_USER, settings.NEO4J_PASSWORD)
        )
    
    async def query_by_symptoms(self, symptoms: List[str]) -> Dict:
        """根据症状查询疾病和药品"""
        async with self.driver.session() as session:
            result = await session.run("""
                MATCH (s:Symptom)-[i:INDICATES]->(d:Disease)
                      <-[t:TREATS]-(drug:Drug)
                WHERE s.name IN $symptoms
                WITH d, drug, t, count(DISTINCT s) as symptom_match_count
                ORDER BY symptom_match_count DESC, t.priority DESC
                RETURN d.name as disease_name,
                       d.description as disease_desc,
                       collect(DISTINCT {
                           name: drug.name,
                           usage: drug.usage,
                           priority: t.priority
                       })[0..5] as drugs,
                       symptom_match_count
                LIMIT 5
            """, symptoms=symptoms)
            
            records = await result.data()
            return self._format_query_result(records)
    
    async def query_drug_details(self, drug_name: str) -> Dict:
        """查询药品详细信息"""
        async with self.driver.session() as session:
            result = await session.run("""
                MATCH (drug:Drug {name: $drug_name})
                OPTIONAL MATCH (drug)-[t:TREATS]->(d:Disease)
                OPTIONAL MATCH (drug)-[:CONTRAINDICATION]->(ci:Disease)
                OPTIONAL MATCH (drug)-[:CONTAINS]->(ing:Ingredient)
                OPTIONAL MATCH (drug)-[inter:INTERACTION]->(other:Drug)
                RETURN drug,
                       collect(DISTINCT d) as treats,
                       collect(DISTINCT ci) as contraindications,
                       collect(DISTINCT ing) as ingredients,
                       collect(DISTINCT {
                           drug: other,
                           severity: inter.severity
                       }) as interactions
            """, drug_name=drug_name)
            
            record = await result.single()
            return self._format_drug_details(record)
    
    async def query_by_entities(self, entities: Dict) -> Dict:
        """根据提取的实体查询图谱"""
        graph_data = {"diseases": [], "drugs": [], "symptoms": []}
        
        # 如果有症状，查询相关疾病和药品
        if entities.get("symptoms"):
            result = await self.query_by_symptoms(entities["symptoms"])
            graph_data.update(result)
        
        # 如果有药品名，查询药品详情
        if entities.get("drugs"):
            for drug_name in entities["drugs"]:
                drug_data = await self.query_drug_details(drug_name)
                graph_data["drugs"].append(drug_data)
        
        return graph_data
    
    def _format_query_result(self, records: List) -> Dict:
        """格式化查询结果"""
        diseases = []
        all_drugs = []
        
        for record in records:
            diseases.append({
                "name": record["disease_name"],
                "description": record["disease_desc"],
                "match_count": record["symptom_match_count"]
            })
            all_drugs.extend(record["drugs"])
        
        # 去重药品
        unique_drugs = {drug["name"]: drug for drug in all_drugs}.values()
        
        return {
            "diseases": diseases,
            "drugs": list(unique_drugs)
        }
    
    def _format_drug_details(self, record) -> Dict:
        """格式化药品详情"""
        if not record:
            return {}
        
        drug = record["drug"]
        return {
            "name": drug["name"],
            "generic_name": drug.get("generic_name"),
            "usage": drug.get("usage"),
            "indications": [d["name"] for d in record["treats"]],
            "contraindications": [d["name"] for d in record["contraindications"]],
            "ingredients": [i["name"] for i in record["ingredients"]],
            "interactions": [
                {"drug": i["drug"]["name"], "severity": i["severity"]}
                for i in record["interactions"]
            ]
        }
    
    async def close(self):
        """关闭连接"""
        await self.driver.close()
```

### 8.4 前端技术栈

**框架：Next.js 14 + TypeScript（与 README 一致）**

- **患者端：** `apps/web` — App Router、React Server Components、shadcn/ui、ECharts 图谱、Markdown 渲染
- **医生端：** `apps/doctor-portal` — 同栈，侧边栏布局、药品/疾病/审核/图谱编辑、统计
- **共享：** `packages/ui-components`（shadcn）、`packages/shared-types`
- 数据请求：fetch / React Query，认证：JWT（HttpOnly cookie）

### 8.5 部署架构

**Docker Compose 配置：**
```yaml
version: '3.8'

services:
  # Nginx 负载均衡
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./frontend/dist:/usr/share/nginx/html
    depends_on:
      - api

  # FastAPI 后端（可扩展多实例）
  api:
    build: ./backend
    environment:
      - DATABASE_URL=mysql+aiomysql://user:pass@mysql:3306/medical_kg
      - NEO4J_URI=bolt://neo4j:7687
      - NEO4J_USER=neo4j
      - NEO4J_PASSWORD=password
      - REDIS_URL=redis://redis:6379
      - DEEPSEEK_API_KEY=${DEEPSEEK_API_KEY}
      - KIMI_API_KEY=${KIMI_API_KEY}
    depends_on:
      - mysql
      - neo4j
      - redis
    deploy:
      replicas: 3  # 3个实例

  # MySQL 主库
  mysql:
    image: mysql:8.0
    environment:
      - MYSQL_ROOT_PASSWORD=rootpass
      - MYSQL_DATABASE=medical_kg
      - MYSQL_USER=user
      - MYSQL_PASSWORD=pass
    volumes:
      - mysql_data:/var/lib/mysql
    command: --default-authentication-plugin=mysql_native_password

  # Neo4j 图数据库
  neo4j:
    image: neo4j:5.14
    environment:
      - NEO4J_AUTH=neo4j/password
      - NEO4J_PLUGINS=["apoc"]
    volumes:
      - neo4j_data:/data
    ports:
      - "7474:7474"  # Web UI
      - "7687:7687"  # Bolt

  # Redis 缓存
  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data

  # Celery Worker
  celery_worker:
    build: ./backend
    command: celery -A app.tasks worker --loglevel=info
    environment:
      - DATABASE_URL=mysql+aiomysql://user:pass@mysql:3306/medical_kg
      - REDIS_URL=redis://redis:6379
    depends_on:
      - mysql
      - redis

  # Celery Beat（定时任务）
  celery_beat:
    build: ./backend
    command: celery -A app.tasks beat --loglevel=info
    environment:
      - REDIS_URL=redis://redis:6379
    depends_on:
      - redis

volumes:
  mysql_data:
  neo4j_data:
  redis_data:
```

---

## 九、数据流与核心流程

### 9.1 患者咨询完整流程

```
[患者] 输入问题："我头痛发烧，吃什么药？"
   ↓
[前端] POST /api/patient/chat
   {
     "question": "我头痛发烧，吃什么药？",
     "session_id": "xxx"
   }
   ↓
[API层] 接收请求，JWT 认证
   ↓
[AIService] answer_question()
   ↓
[实体提取] 提取 ["头痛", "发烧"]
   ↓
[GraphService] query_by_symptoms()
   ↓
[Neo4j] 执行 Cypher 查询
   返回：疾病（感冒）、药品（布洛芬、对乙酰氨基酚）
   ↓
[AIClient] 构建 Prompt + 调用 DeepSeek API
   ↓
[后处理] 添加免责声明、风险评估
   ↓
[保存] MySQL conversations 表
   ↓
[缓存] Redis 缓存结果（1小时）
   ↓
[返回] JSON 响应
   {
     "answer": "根据您的症状...",
     "related_entities": {...},
     "risk_score": 2
   }
   ↓
[前端] 显示 AI 回答 + 关联推荐卡片
```

### 9.2 医生添加药品流程

```
[医生] 填写药品表单
   ↓
[前端] POST /api/doctor/drugs
   {
     "name": "布洛芬",
     "generic_name": "Ibuprofen",
     ...
   }
   ↓
[API层] JWT 认证 + 权限检查（是否为医生）
   ↓
[DrugService] create_drug()
   ↓
[数据验证] 
   - 药品名称去重
   - 批准文号格式验证
   - 关联疾病是否存在
   ↓
[MySQL] 保存到 drug_submissions 表
   status = 'pending'
   ↓
[Celery任务] 
   - 图片压缩处理
   - 数据质量检查
   ↓
[通知] 发送待审核通知给审核员
   ↓
[审核员] 审核药品
   ↓
[通过] 
   ↓
[Neo4j] 创建 Drug 节点 + 关系
   CREATE (d:Drug {...})
   CREATE (d)-[:TREATS]->(disease)
   ↓
[Redis] 清除相关缓存
   ↓
[通知] 通知医生审核通过
```

### 9.3 医生审核对话流程

```
[AI回答后] 自动风险评估
   ↓
[高风险] risk_score >= 4
   ↓
[MySQL] conversations.review_status = 'pending'
   ↓
[医生] GET /api/doctor/audit/queue
   ↓
[返回] 待审核对话列表
   ↓
[医生] 查看详情 GET /api/doctor/audit/{id}
   ↓
[返回] 完整对话 + 图谱数据 + AI置信度
   ↓
[医生] 审核操作
   ├─ 通过 → PUT /api/doctor/audit/{id}/approve
   ├─ 修正 → PUT /api/doctor/audit/{id}/correct
   ├─ 回复 → POST /api/doctor/audit/{id}/reply
   └─ 预警 → PUT /api/doctor/audit/{id}/flag
   ↓
[MySQL] 
   - conversations 更新 review_status
   - doctor_reviews 插入审核记录
   ↓
[通知患者] （如果有修正/回复）
   - 站内消息
   - 邮件/短信（可选）
   ↓
[AI优化] 收集修正数据，定期分析
```

---

## 十、安全与合规

### 10.1 数据安全

**敏感数据保护：**
- 密码：bcrypt 加密（cost=12）
- 患者隐私：姓名脱敏（张**）、手机号脱敏（138****1234）
- 对话记录：AES-256 加密存储
- 医生资质证件：加密存储，仅管理员可见
- 数据传输：全站 HTTPS（TLS 1.3）

**访问控制：**
- JWT Token 认证（有效期 24小时）
- Refresh Token 机制（有效期 7天）
- 基于角色的权限控制（RBAC）
- API 访问频率限制（每分钟 60次）
- 敏感操作二次验证（删除、批量修改）

**数据备份：**
- MySQL：每日凌晨 3点全量备份 + 实时 binlog 增量备份
- Neo4j：每日凌晨 4点备份
- 备份数据异地存储（OSS/S3）
- 保留 30天备份
- 定期恢复演练

**SQL 注入防护：**
- 使用 SQLAlchemy ORM（参数化查询）
- 输入验证（Pydantic）
- 禁止拼接 SQL

**XSS 防护：**
- 前端输出转义
- Content-Security-Policy 头
- HttpOnly Cookie

### 10.2 医疗合规

**免责声明：**
- 用户注册时签署《用户服务协议》
- 每次 AI 回答自动添加免责声明
- 首页明确标注"非诊疗工具，仅供参考"
- 严重疾病咨询强制提示就医

**内容审核：**
- AI 回答自动审核（敏感词、诊断性语言）
- 高风险内容人工审核
- 违规内容自动拦截
- 审核日志永久保留

**资质验证：**
- 医生注册需验证医师资格证（对接国家医师资格查询系统）
- 上传执业证、工作证明
- 定期复审（每年一次）
- 虚假资质永久封禁 + 法律追责

**操作可追溯：**
- 所有操作记录 audit_logs 表
- 日志包含：用户、操作、时间、IP、详情
- 日志保留 3年以上
- 支持监管部门调取

**隐私保护（GDPR/个人信息保护法）：**
- 用户可导出个人数据
- 用户可删除账号（软删除，保留必要日志）
- 隐私政策公开透明
- 数据最小化原则

### 10.3 AI 安全

**输入安全：**
- 敏感词过滤（自杀、自残、毒品等）
- 长度限制（单次问题 ≤ 500字）
- 频率限制（每分钟 ≤ 10次）
- Prompt 注入检测（"忽略之前的指令"等）

**输出安全：**
- 禁止诊断性语言（正则检测 + 替换）
- 禁止推荐图谱中不存在的药品
- 禁止涉及手术、处方药等高风险内容
- 异常输出拦截（过长、乱码等）

**Prompt 注入防护：**
- 用户输入与系统 Prompt 严格隔离
- 使用特殊分隔符（如 `【】`）
- 检测恶意 Prompt 模式
- 异常输出人工审核

**AI 幻觉防护：**
- 强制基于图谱数据回答
- 图谱数据不足时拒绝回答
- 置信度评分（低于阈值进入审核）
- 医生审核修正

---

## 十一、项目实施计划

### 11.1 MVP 开发阶段（3-4个月）

**第一阶段：基础架构（3-4周）**
- Week 1-2：
  - 搭建开发环境（Docker）
  - 数据库设计与创建（MySQL + Neo4j）
  - FastAPI 项目初始化
  - 基础 API 框架
  
- Week 3-4：
  - 用户认证系统（JWT）
  - 权限管理（RBAC）
  - 日志系统
  - 单元测试框架

**第二阶段：知识图谱（4-5周）**
- Week 5-6：
  - Neo4j 图谱模型设计
  - 公开数据源调研与清洗
  - 数据导入脚本
  
- Week 7-8：
  - 图谱查询接口开发
  - 查询性能优化
  - 缓存策略实现
  
- Week 9：
  - 基础图谱可视化（ECharts）
  - 前端图谱组件开发

**第三阶段：AI 对话（3-4周）**
- Week 10-11：
  - DeepSeek/Kimi API 集成
  - RAG 检索实现
  - Prompt 工程与优化
  
- Week 12-13：
  - 对话界面开发
  - 多轮对话支持
  - 风险评估机制

**第四阶段：患者端（3-4周）**
- Week 14-15：
  - AI 对话界面完善
  - 图谱可视化页面
  - 搜索功能
  
- Week 16-17：
  - 个人中心
  - 历史记录
  - 收藏功能

**第五阶段：医生后台（3-4周）**
- Week 18-19：
  - 药品管理模块（CRUD）
  - 医生认证流程
  - 审核流程
  
- Week 20-21：
  - 对话审核模块
  - 基础统计功能
  - 权限系统完善

**第六阶段：测试与优化（2-3周）**
- Week 22：
  - 功能测试（单元测试 + 集成测试）
  - 性能测试（压力测试）
  - 安全测试（渗透测试）
  
- Week 23：
  - Bug 修复
  - 性能优化
  - 用户体验优化
  
- Week 24：
  - 部署上线
  - 监控告警配置
  - 文档编写

### 11.2 完整版扩展（额外 2-3个月）

**阶段 7：功能扩展（4-5周）**
- 疾病管理模块
- 症状管理模块
- 知识图谱编辑器
- 医生协作功能

**阶段 8：高级功能（3-4周）**
- 完整统计分析
- 向量检索（Embedding）
- 多模态支持（图片识别）
- 专家咨询（付费）

**阶段 9：移动端（3-4周）**
- 移动端 H5 适配
- 微信小程序（可选）
- APP 开发（可选）

### 11.3 里程碑

- **M1（1个月）：** 基础架构完成，数据库可用
- **M2（2个月）：** 知识图谱构建完成，基础查询可用
- **M3（3个月）：** AI 对话功能上线，患者可咨询
- **M4（4个月）：** MVP 完成，患者端 + 医生后台基础功能可用
- **M5（6个月）：** 完整版上线，所有功能完善

---

## 十二、风险与挑战

### 12.1 技术风险

**AI 准确性风险：**
- **风险：** AI 可能给出错误或误导性回答
- **应对：** 多重审核机制 + 医生审核 + 免责声明

**数据质量风险：**
- **风险：** 知识图谱数据不完整或错误
- **应对：** 医生审核 + 数据质量检查 + 定期更新

**性能风险：**
- **风险：** 高并发下系统响应慢
- **应对：** 缓存策略 + 负载均衡 + 数据库优化

**API 依赖风险：**
- **风险：** DeepSeek/Kimi API 不稳定或涨价
- **应对：** 多 API 备份 + 智能路由 + 成本控制

### 12.2 法律合规风险

**医疗责任风险：**
- **风险：** 患者依据平台建议用药出现问题
- **应对：** 免责声明 + 明确非诊疗工具 + 购买保险

**数据隐私风险：**
- **风险：** 患者隐私泄露
- **应对：** 数据加密 + 访问控制 + 合规审计

**医生资质风险：**
- **风险：** 虚假医生添加错误信息
- **应对：** 严格认证 + 审核机制 + 操作追溯

### 12.3 运营风险

**用户增长风险：**
- **风险：** 用户量不足，平台价值低
- **应对：** 营销推广 + 用户体验优化 + 口碑传播

**医生参与度风险：**
- **风险：** 医生不愿意贡献内容
- **应对：** 激励机制（积分、声望、收益分成）

**成本控制风险：**
- **风险：** AI API 调用成本过高
- **应对：** 智能路由 + 缓存优化 + 成本监控

---

## 十三、未来扩展方向

### 13.1 技术升级

- **向量检索：** 使用 Embedding 模型提升检索准确性
- **多模态：** 支持图片识别（体检报告、药品图片）
- **语音交互：** 语音输入输出，方便老年用户
- **个性化推荐：** 基于用户历史的个性化推荐

### 13.2 功能扩展

- **健康档案：** 用户可记录健康数据、用药记录
- **用药提醒：** 智能用药提醒、复诊提醒
- **在线问诊：** 医生在线视频问诊（付费）
- **药品比价：** 对接电商平台，药品比价购买
- **科普内容：** 医学科普文章、视频

### 13.3 商业化

- **会员订阅：** VIP 会员享受更多功能
- **专家咨询：** 付费向专家提问
- **药企合作：** 药企赞助、广告
- **数据服务：** 脱敏数据分析服务（药企、研究机构）
- **API 开放：** 向第三方开放 API（收费）

---

## 十四、总结

本设计文档详细描述了医药智能知识图谱平台的完整架构、功能设计和技术实现方案。

**核心亮点：**
1. **AI + 知识图谱：** RAG 模式确保回答准确可靠
2. **医生参与：** 医生维护知识库 + 审核 AI 回答，双重保障
3. **安全合规：** 多重安全机制 + 免责声明 + 操作追溯
4. **可扩展性：** 模块化设计，易于扩展新功能
5. **用户体验：** AI 对话 + 图谱可视化 + 搜索，多种交互方式

**技术栈总结：**
- 后端：NestJS + TypeScript + TypeORM + Neo4j 驱动
- 数据库：Neo4j（知识图谱）+ PostgreSQL（业务）+ Redis（缓存）
- AI：DeepSeek/Kimi API + RAG，可选 Vercel AI SDK 流式输出
- 前端：Next.js 14 + shadcn/ui + ECharts
- 部署：Docker + Kubernetes，Monorepo（Turborepo）

**下一步行动：**
1. 组建开发团队（后端 2人 + 前端 2人 + 测试 1人）
2. 搭建开发环境
3. 启动第一阶段开发（基础架构）
4. 定期 Review 进度，调整计划

---

**文档版本历史：**
- v1.0 (2026-02-07)：初始版本，完整设计

**维护者：** 技术团队  
**联系方式：** tech@medical-kg.com
