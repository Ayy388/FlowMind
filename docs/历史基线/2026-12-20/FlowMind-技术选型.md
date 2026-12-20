# FlowMind · 智流 技术选型

V1.0　2026 年 12 月 20 日　｜　[产品需求 V1.3](FlowMind-产品需求文档.md) · [系统架构设计](FlowMind-系统架构设计.md)

**决策**　用 React 和 TypeScript 构建客户网页与企业工作台。一个 Python 后端同时提供 FastAPI 业务接口和 LangChain 模型调用，MySQL 保存业务事实。先验证同一组订单在传统列表与 AI 追问中的查询结果，再扩展到录单和月报。

本文区分已确认的技术路线、建议采用的版本基线与待执行的联调测试。文档核对不能代替安装、运行和模型实测。

## 1　选型依据

| 约束 | 取舍 | 验证方式 |
| --- | --- | --- |
| 单人完成双端、AI 与管理功能 | 一个前端工程、一套后端业务服务、一个关系数据库 | 给常规订单列表和 AI 查询增加同一筛选字段时，只改一处筛选规则 |
| 业务员会在对话与表格间切换 | 两个入口复用筛选、明细和表单组件 | 在表格改目的地，再追问时间条件，复测 Y22 |
| 查询、金额和比率要可复核 | 模型选择工具和组织说明，服务端计算并绑定来源 | Y11 筛出唯一一单，Y23 拦截线路比率调换 |
| 学生需要掌握全栈与大模型应用开发 | 前端练习交互与状态管理，后端练习事务、授权、结构化输出和工具调用 | 能从用户提问追到实际查询条件、数据范围与结果 |
| 答辩时可能遇到接口超时 | 常规业务无需调用模型，AI 失败时可回到已有筛选或表单 | 断开模型后执行 Y16 和一次完整履约 |

### 为什么选择 Python 与 LangChain

| 方案 | 对本课题的收益 | 代价与决定 |
| --- | --- | --- |
| FastAPI + LangChain | 同一语言实现业务服务与模型适配，可用 Pydantic 描述接口、工具参数和输出 | 需要自行划分模块、处理事务和流式响应。采用 |
| Spring Boot + Spring AI | 适合已有 Java 业务服务的项目，同样可以实现工具调用 | 本项目尚无 Java 存量业务代码，当前学习目标更偏向 Python AI 应用开发。保留为备选 |
| Spring Boot + 独立 Python 服务 | 两个团队可以独立部署和发布 | 需维护跨服务身份、超时和两套构建流程，首版不采用 |
| FastAPI + 厂商 SDK 直连 | 固定单模型时接入路径短 | 本项目需要复用多模型消息格式、工具定义和结构化响应，选用 LangChain 统一适配 |

框架流行程度只作参考。决策依据是现有代码、任务复杂度、联调成本和学习目标。Java 方案的工具能力可参见 [Spring AI 工具调用](https://docs.spring.io/spring-ai/reference/api/tools.html)。

## 2　技术清单与职责

以下版本是建项候选范围。实际补丁版本在完成依赖解析和联调后写入锁文件，仓库主分支的声明仅用于筛查明显冲突。

| 层次 | 技术选择 | 在 FlowMind 中的职责 |
| --- | --- | --- |
| 前端运行与构建 | Node.js 22.12+ 的 22.x 环境、Vite、TypeScript、React 19 | 按客户和企业划分路由，共用业务组件。生产环境仅部署构建产物 |
| 风格与组件 | shadcn/ui、Tailwind CSS 4、Motion | 会话区、表格、表单和对话框。关闭非必要动效后操作仍可完成 |
| 状态 | TanStack Query、Zustand | 前者维护接口结果与失效刷新，后者仅保留选中项、面板等界面状态。生效的会话条件由服务端确认 |
| 图表 | Apache ECharts | 线路对比、签收趋势和经营指标。点击数据点能打开相同范围的明细 |
| API | Python 3.12、FastAPI、Pydantic 2 | 参数约束、响应模型、OpenAPI 契约及事件流。同步数据库调用在工作线程内完成 |
| 持久化 | MySQL 8.4 LTS、SQLAlchemy 2.0、PyMySQL、Alembic | 交易数据、唯一约束、版本检查、统计聚合与表结构迁移 |
| 认证与授权 | PyJWT、RBAC、客户归属校验 | JWT 识别会话。角色决定动作，实时客户归属限定记录范围，按角色裁剪字段 |
| AI 接入 | LangChain 1.x、langchain-openai 1.x | 绑定允许的工具，提取参数，处理工具调用结果。服务商通过配置切换 |
| 流式交互 | Fetch + SSE | POST 发送问题并读取事件流，分别展示执行进度、校验后的结果和结束状态 |
| 部署 | Docker Compose | 首版运行应用和数据库两个服务。前端静态文件由应用同源提供，巡检任务只启动一份 |

### 依赖兼容性核对

- **界面**　[Vite 环境说明](https://vite.dev/guide/)列出 Node.js 22.12+ 等要求，具体模板还需复核。[shadcn/ui](https://ui.shadcn.com/docs/tailwind-v4)提供 React 19 与 Tailwind 4 组合。[React Query](https://github.com/TanStack/query/blob/main/packages/react-query/package.json) 和 [Motion](https://github.com/motiondivision/motion/blob/main/packages/motion/package.json) 的依赖声明覆盖 React 19。建项时检查所选组件与 Zustand 的实际 peerDependencies。
- **Python**　核对 [FastAPI](https://github.com/fastapi/fastapi/blob/master/pyproject.toml)、[LangChain](https://github.com/langchain-ai/langchain/blob/master/libs/langchain_v1/pyproject.toml) 与 [langchain-openai](https://github.com/langchain-ai/langchain/blob/master/libs/partners/openai/pyproject.toml) 的项目声明，Python 3.12 在三者范围内。Pydantic 先按 2.9 及以上的 2.x 版本解析，两个 LangChain 包须共用能满足各自约束的 langchain-core。
- **事件流**　使用 FastAPI 原生 EventSourceResponse 时选 0.135.0 及以上且支持该接口的版本。[官方 SSE 说明](https://fastapi.tiangolo.com/tutorial/server-sent-events/)提供 POST 示例。浏览器通过 [Fetch 响应流](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#streaming_the_response_body)携带认证头，按事件边界解析。测试包含跨块中文和中途断开。
- **数据库**　选用 [MySQL 8.4](https://dev.mysql.com/doc/refman/8.4/en/mysql-releases.html) 和 [SQLAlchemy 的 PyMySQL 方言](https://docs.sqlalchemy.org/en/20/dialects/mysql.html)。开发与演示使用相同数据库。按[会话并发约束](https://docs.sqlalchemy.org/en/20/orm/session_basics.html#is-the-session-thread-safe-is-asyncsession-safe-to-share-in-concurrent-tasks)隔离请求，不跨线程共享 Session。[Alembic 自动生成](https://alembic.sqlalchemy.org/en/latest/autogenerate.html)的迁移须复核后在独立测试库执行。

## 3　LangChain 的使用边界

采用[模型工具绑定](https://docs.langchain.com/oss/python/langchain/models)和[结构化输出](https://docs.langchain.com/oss/python/langchain/structured-output)。查单时让模型提出筛选条件，估价时提取必要输入，报告生成时引用已经算好的指标。后端决定是否执行、允许返回哪些字段以及是否接受结果。

**首版不编写自定义 LangGraph 工作流。** 当前 [LangChain 包声明](https://github.com/langchain-ai/langchain/blob/master/libs/langchain_v1/pyproject.toml)包含 LangGraph 依赖。业务审批保存在订单与报价记录中。未来若引入跨会话暂停、分支恢复等长任务，再评估是否直接使用 [LangGraph](https://docs.langchain.com/oss/python/langchain/overview)。

### 模型接入判定

参考 [ChatOpenAI 接入说明](https://docs.langchain.com/oss/python/integrations/chat/openai)，首版限定兼容 Chat Completions 的通用消息和工具字段。可配置服务地址只能说明能切换请求目标，工具支持需按端点验证。

1. 管理员选择已允许的服务地址，填写模型标识和密钥引用。用模拟数据检查基础对话、工具选择、参数格式、调用编号匹配及工具结果回传。
2. 对缺项追问、两轮筛选和结构化报告分别做测试。允许通过工具参数返回结构化结果，解析失败时阻止展示。服务端能独立推送进度，无须依赖模型逐字输出。
3. 测试通过后才切换。正在执行的请求沿用原配置版本，新会话轮次使用新配置。失败保留原配置，记录失败步骤和脱敏错误。
4. 正式验收按 PRD 的 Y15 对两个真实候选模型分别执行同一组任务，再用一个缺少工具能力的配置做反例。模拟响应只能验证应用处理逻辑。

## 4　许可与交付

下表为项目级许可证核对，链接指向上游仓库或官方发行说明。构建时另查实际锁定的依赖、复制的组件及其附带声明。

| 标识 | 组件与依据 |
| --- | --- |
| MIT | [React](https://github.com/facebook/react)、[Vite](https://github.com/vitejs/vite/blob/main/LICENSE)、[shadcn/ui](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md)、[Tailwind CSS](https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE)、[Motion](https://github.com/motiondivision/motion/blob/main/LICENSE.md)、[Zustand](https://github.com/pmndrs/zustand/blob/main/LICENSE)、[TanStack Query](https://github.com/TanStack/query/blob/main/LICENSE) |
| MIT | [FastAPI](https://github.com/fastapi/fastapi/blob/master/LICENSE)、[Pydantic](https://github.com/pydantic/pydantic/blob/main/LICENSE)、[PyJWT](https://github.com/jpadilla/pyjwt/blob/master/LICENSE)、[SQLAlchemy](https://github.com/sqlalchemy/sqlalchemy/blob/main/LICENSE)、[Alembic](https://github.com/sqlalchemy/alembic/blob/main/LICENSE)、[PyMySQL](https://github.com/PyMySQL/PyMySQL/blob/main/LICENSE) |
| MIT | [LangChain](https://github.com/langchain-ai/langchain/blob/master/LICENSE)、[langchain-openai](https://github.com/langchain-ai/langchain/blob/master/libs/partners/openai/pyproject.toml)、[LangGraph](https://github.com/langchain-ai/langgraph/blob/main/LICENSE) |
| Apache-2.0 | [TypeScript](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt)、[ECharts](https://github.com/apache/echarts/blob/master/LICENSE)、[Docker Compose](https://github.com/docker/compose/blob/main/LICENSE) |
| GPL | [MySQL Community Edition](https://www.mysql.com/products/community/)，按独立数据库服务部署 |

交付源代码、锁文件、迁移、模拟数据、部署说明与相应许可声明。数据库使用镜像引用，提交包不附数据库二进制、真实客户资料或访问密钥。模型服务的费用与数据条款按最终选定的服务另查。

## 5　建项后的验证顺序

| 步骤 | 通过依据 |
| --- | --- |
| 安装与构建 | 干净环境按锁文件安装，前端类型检查与生产构建成功，后端依赖检查通过 |
| 数据访问 | 空库迁移成功，模拟订单可读写，重复提交只生成一单，冲突请求只有一个生效 |
| 首个 AI 场景 | 对照 Y11、Y22、Y26 验证多轮筛选、界面改条件和全量结果，记录真实工具参数 |
| 报告与权限 | 执行 Y12、Y23、Y25、Y28，检查越权、数据错配、撤权和流式响应 |
| 可复现交付 | 按部署说明在新环境启动，执行 Y01 至 Y28，另附 30 项查询对照结果及模型信息 |

当前仅完成设计与上游资料核对，以上运行验证尚未执行。
