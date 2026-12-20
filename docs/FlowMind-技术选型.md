# FlowMind · 智流 技术选型

V1.1　2026 年 12 月 21 日　｜　[产品需求 V1.4](FlowMind-产品需求文档.md) · [系统架构设计 V1.1](FlowMind-系统架构设计.md)

**决策**　用 React 和 TypeScript 构建客户网页与企业工作台。一个 Python 后端同时提供 FastAPI 业务接口和 LangChain 模型调用，MySQL 保存业务事实。先验证同一组订单在传统列表与 AI 追问中的查询结果，再扩展到录单和月报。

**决策状态**　主栈和模块化单体已确认。第 2 节版本是候选范围，第 3 节限额和第 5 节性能目标是首轮试验值。实际依赖组合、两个候选模型的能力及调用费用均未验证。下文 R 编号对应[项目基线评审报告](FlowMind-项目基线评审报告.md)，Y 编号引用现行需求用例。

## 1　选型依据

| 约束 | 取舍 | 验证方式 |
| --- | --- | --- |
| 单人完成双端、AI 与管理功能 | 一个前端工程、一套后端业务服务、一个关系数据库 | 为列表和 AI 查询增加同一筛选字段时，两个入口复用同一授权与筛选逻辑 |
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

选型主要依据是代码复用、任务复杂度和联调成本。[Spring AI](https://docs.spring.io/spring-ai/reference/api/tools.html)同样提供工具调用。若真实端点无法通过共用协议完成任务，先定位模型、协议或适配层差异，再比较替换端点和改用 SDK 的成本。技术决策变更时记录触发条件、备选方案、验证结果和生效版本（R19）。

## 2　技术清单与职责

首轮解析依赖时保存锁文件。通过第二环境复演后再将具体依赖版本与镜像摘要定为交付基线。上游主分支声明只用于筛查明显冲突。

| 层次 | 技术选择 | 在 FlowMind 中的职责 |
| --- | --- | --- |
| 前端构建 | Node.js 24 LTS、Vite、TypeScript、React 19 | 按客户和企业划分路由，共用业务组件。前端仅部署静态构建产物 |
| 风格与组件 | shadcn/ui、Tailwind CSS 4、Motion | 会话区、表格、表单和对话框。关闭非必要动效后操作仍可完成 |
| 状态 | TanStack Query、React 本地状态，Zustand 按需 | 查询缓存与失效刷新交给 TanStack Query。仅当多个组件需共享临时界面状态时引入 Zustand |
| 图表 | Apache ECharts | 线路对比、签收趋势和经营指标。点击数据点能打开相同范围的明细 |
| API | Python 3.12、FastAPI、Pydantic 2 | 参数约束、响应模型、OpenAPI 契约及事件流。同步数据库调用在工作线程内完成 |
| 持久化 | MySQL 8.4 LTS、SQLAlchemy 2.0、PyMySQL、Alembic | 交易数据、唯一约束、版本检查、统计聚合与表结构迁移 |
| 认证与授权 | Argon2id、PyJWT、RBAC、客户归属校验 | 登录校验、会话失效、动作权限、记录范围与字段裁剪 |
| AI 接入 | LangChain 1.x、langchain-openai 1.x | 绑定允许的工具，提取参数，处理工具调用结果。服务商通过配置切换 |
| 流式交互 | Fetch + SSE | POST 发送问题并读取事件流，分别展示执行进度、校验后的结果和结束状态 |
| 部署 | Docker Compose | 首版运行应用和数据库两个服务。前端静态文件由应用同源提供，巡检任务只启动一份 |

### 依赖兼容性核对

- **构建环境**　按 [Node.js 发布计划](https://github.com/nodejs/Release/blob/main/schedule.json)，22 系列计划于 2027 年 4 月 30 日结束支持，24 系列为 2028 年 4 月 30 日。优先试用 24 LTS 以减少交付期升级风险。仍须核对 [Vite 与模板的实际要求](https://vite.dev/guide/)，运行类型检查和生产构建。
- **界面**　[shadcn/ui](https://ui.shadcn.com/docs/tailwind-v4)提供 React 19 与 Tailwind 4 组合。[React Query](https://github.com/TanStack/query/blob/main/packages/react-query/package.json) 和 [Motion](https://github.com/motiondivision/motion/blob/main/packages/motion/package.json) 的依赖声明覆盖 React 19。引入组件时检查实际 peerDependencies。
- **Python**　核对 [FastAPI](https://github.com/fastapi/fastapi/blob/master/pyproject.toml)、[LangChain](https://github.com/langchain-ai/langchain/blob/master/libs/langchain_v1/pyproject.toml) 与 [langchain-openai](https://github.com/langchain-ai/langchain/blob/master/libs/partners/openai/pyproject.toml) 的项目声明，Python 3.12 在三者范围内。Pydantic 先按 2.9 及以上的 2.x 版本解析，两个 LangChain 包须共用能满足各自约束的 langchain-core。
- **事件流**　使用 FastAPI 原生 EventSourceResponse 时选 0.135.0 及以上且支持该接口的版本。[官方 SSE 说明](https://fastapi.tiangolo.com/tutorial/server-sent-events/)提供 POST 示例。浏览器通过 [Fetch 响应流](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#streaming_the_response_body)携带认证头，按事件边界解析。测试包含跨块中文和中途断开。
- **数据库**　开发与演示统一使用 [MySQL 8.4](https://dev.mysql.com/doc/refman/8.4/en/mysql-releases.html) 和 [SQLAlchemy 的 PyMySQL 方言](https://docs.sqlalchemy.org/en/20/dialects/mysql.html)。MySQL 8.4 默认采用 [caching_sha2_password](https://dev.mysql.com/doc/refman/8.4/en/caching-sha2-pluggable-authentication.html)。按 [PyMySQL 安装说明](https://pymysql.readthedocs.io/en/latest/user/installation.html)核对连接方式与 `PyMySQL[rsa]` 依赖，测试新账号首次连接和数据库重启后重新连接。
- **一致性**　遵循 [SQLAlchemy 会话并发约束](https://docs.sqlalchemy.org/en/20/orm/session_basics.html#is-the-session-thread-safe-is-asyncsession-safe-to-share-in-concurrent-tasks)，在线程内创建、使用并关闭 Session。报表按 [InnoDB 一致性读](https://dev.mysql.com/doc/refman/8.4/en/innodb-consistent-read.html)在同一个 REPEATABLE READ 事务中读取指标和来源，固定样本后即释放数据库连接，再调用模型。这样可避免模型等待期间长期占用事务。

### 登录、权限与工作空间（R01、R03、R04、R18）

- **登录**　密码使用 Argon2id 保存哈希，候选库 [argon2-cffi](https://github.com/hynek/argon2-cffi/blob/main/pyproject.toml) 的项目声明覆盖 Python 3.12。按 [OWASP 口令存储建议](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)选取参数并在演示机器实测。同源部署，前端只在内存保存 Bearer 令牌，不写入 URL、日志或持久化缓存。JWT 自签发起 30 分钟有效，不提供自动续期。整页刷新或令牌过期后需重新登录，再按当前权限打开原对话。
- **授权**　一个账号只承担一个角色。客户与内部身份分开，系统管理员为受信任的账号管理员，不能自改角色。按 [OWASP 会话管理](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)与[逐请求授权建议](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)，后端逐次检验令牌、账号状态、登录会话版本与实时归属。退出、停用和角色变更使该账号所有旧登录令牌失效。客户转交后按最新归属复核，换账号或失权时清除相关缓存和预览。
- **对话与选择**　应用筛选和追问共用服务端筛选版本，旧结果不得覆盖新条件。工作空间选择版本单独管理，换选即作废旧预览，预览最长有效 10 分钟。确认仍由普通业务接口重新检查目标、状态、内容及业务版本。登录、筛选、选择和订单版本分别校验。
- **留存与凭据**　站内对话内容保留 30 天，脱敏调用日志保留 90 天，期满清理。已保存的业务报告按各自权限独立管理。模型配置仅存密钥引用，运行时由后端读取。轮换后验证新凭据可用、旧凭据失效。日志与错误响应不得包含密钥、令牌、原始发货消息和联系方式。

## 3　LangChain 的使用边界

采用[模型工具绑定](https://docs.langchain.com/oss/python/langchain/models)和[结构化输出](https://docs.langchain.com/oss/python/langchain/structured-output)。查单时让模型提出筛选条件，估价时提取必要输入，报告生成时引用已经算好的指标。后端决定是否执行、允许返回哪些字段以及是否接受结果。

**首版不编写自定义 LangGraph 工作流。** 当前 [LangChain 包声明](https://github.com/langchain-ai/langchain/blob/master/libs/langchain_v1/pyproject.toml)包含 LangGraph 依赖。业务审批保存在订单与报价记录中。未来若引入跨会话暂停、分支恢复等长任务，再评估是否直接使用 [LangGraph](https://docs.langchain.com/oss/python/langchain/overview)。

### 允许发送给模型的内容（R02、R08）

界面显示、模型输入与日志各用独立字段清单。用户原文、客户备注和工具返回内容均作为数据处理，不能提高权限。首轮请求、追问、工具回传和切换供应商均执行同一检查。

| 场景 | 允许发给模型 | 留在应用内 |
| --- | --- | --- |
| 发货与估价 | 可靠分离后的城市、货物描述、单位、收发代号与缺项 | 姓名、电话、门牌与代号映射。分离失败时改用分栏填写 |
| 查单 | 必要筛选条件、请求内对象代号、完成本轮所需的状态或统计 | 登录身份、原始订单明细、未授权历史。实际列表由后端直接交给界面 |
| 异常及报表 | 已核实的证据类型、指标引用、分组代号、期间、比较方向和必要的非财务统计 | 客户身份、内部批注及所有实际金额。费用和毛利只在后端按引用填入，单笔分组也不发送具体金额 |

用 Y25、Y32、Y39 分别核对模拟样本的实际外发字段、表单回填和报告依据。使用刻意设置的模拟标记检查模型请求、日志与错误响应。未通过校验的内容不得经事件流提前展示。

### 端点接入与切换（R14）

按 [ChatOpenAI 接入说明](https://docs.langchain.com/oss/python/integrations/chat/openai)，首版仅依赖 Chat Completions 通用消息和工具字段。第三方的非标准扩展字段不作为业务前提。

1. **模拟预检**　管理员选择允许的服务地址，填写模型标识和密钥引用。用模拟工具验证对话、参数结构、工具调用编号、结果回传及结构化输出。只有同一配置版本测试通过后才能启用。失败保留旧配置并记录脱敏原因。
2. **真实模型对照**　尽早准备两个具备使用条件的真实候选模型。由对应业务测试账号使用相同的模拟数据、固定时刻和工具定义执行 Y15。比较缺项追问、订单集合、逐字段草稿、权限和报告引用。再用缺少工具能力的配置做反例。
3. **同会话切换**　在 A 等待工具结果时启用 B。本轮回传仍采用 A 的配置，下一轮由 B 基于服务端已生效条件继续，重新鉴权并筛选外发字段，禁止整段转发历史。切换失败时下一轮仍使用上一有效配置。记录每轮实际配置版本和工具编号。

### 时限与成本记录（R15）

| 首轮试验项 | 单轮总时限 | 工具执行次数上限 | 超限后可继续的操作 |
| --- | ---: | ---: | --- |
| AI 查单 | 30 秒 | 4 次 | 回到常规列表，读取最近生效的筛选 |
| 分析报告 | 60 秒 | 6 次 | 查看已核实的统计和明细，禁止保存未完成报告 |

单轮时限从后端收到请求开始，包含模型等待、工具执行、重试和结果校验。每次工具执行计一次，失败重试照计，并行工具分别计数。最后一次允许的调用可以正常完成校验。请求第 5 次查单工具或第 7 次报告工具时拒绝执行。分页工具默认每页 20 笔，最大 100 笔，统计总量与当页长度分开。超时或断流按 Y16、Y28 验证。工具次数和模型调用次数分开记录。

联调前记录模型标识、服务条款、可用额度、费率及计价单位。逐次记录配置版本、耗时、输入与输出用量、重试及失败原因。按各端点的实际计价单位分别计算输入费、输出费和其他计费项。每次实际计费的重试单列，再按任务汇总。模型或费率未确定、服务不返回必要用量时标记“未验证”，不得把未知费用记为零。录制或模拟响应可用于演示，无法替代双模型实测。

## 4　许可与交付

下表为项目级许可证核对，链接指向上游仓库或官方发行说明。构建时另查实际锁定的依赖、复制的组件及其附带声明。

| 标识 | 组件与依据 |
| --- | --- |
| MIT | [React](https://github.com/facebook/react)、[Vite](https://github.com/vitejs/vite/blob/main/LICENSE)、[shadcn/ui](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md)、[Tailwind CSS](https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE)、[Motion](https://github.com/motiondivision/motion/blob/main/LICENSE.md)、[Zustand](https://github.com/pmndrs/zustand/blob/main/LICENSE)、[TanStack Query](https://github.com/TanStack/query/blob/main/LICENSE) |
| MIT | [FastAPI](https://github.com/fastapi/fastapi/blob/master/LICENSE)、[Pydantic](https://github.com/pydantic/pydantic/blob/main/LICENSE)、[PyJWT](https://github.com/jpadilla/pyjwt/blob/master/LICENSE)、[argon2-cffi](https://github.com/hynek/argon2-cffi/blob/main/LICENSE)、[SQLAlchemy](https://github.com/sqlalchemy/sqlalchemy/blob/main/LICENSE)、[Alembic](https://github.com/sqlalchemy/alembic/blob/main/LICENSE)、[PyMySQL](https://github.com/PyMySQL/PyMySQL/blob/main/LICENSE) |
| MIT | [LangChain](https://github.com/langchain-ai/langchain/blob/master/LICENSE)、[langchain-openai](https://github.com/langchain-ai/langchain/blob/master/libs/partners/openai/pyproject.toml)、[LangGraph](https://github.com/langchain-ai/langgraph/blob/main/LICENSE) |
| Apache-2.0 | [TypeScript](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt)、[ECharts](https://github.com/apache/echarts/blob/master/LICENSE)、[Docker Compose](https://github.com/docker/compose/blob/main/LICENSE) |
| GPL | [MySQL Community Edition](https://www.mysql.com/products/community/)，按独立数据库服务部署 |

交付源代码、锁文件、迁移、模拟数据、部署说明与相应许可声明。数据库使用镜像引用，提交包不附数据库二进制、真实客户资料或访问密钥。模型服务的费用与数据条款按最终选定的服务另查。

## 5　工程验收与论文实验

### 工程验收（R15、R17、R18）

| 阶段 | 操作与判定 | 记录 |
| --- | --- | --- |
| 环境与构建 | 在干净环境按锁文件安装。前端完成类型检查与生产构建，后端通过依赖检查 | 操作系统、运行时、包管理器、锁文件版本、镜像摘要和构建日志 |
| 首次启动 | 通过 [Compose 健康检查](https://docs.docker.com/compose/how-tos/startup-order/)等待数据库可用，再由应用启动流程执行一次已复核的 [Alembic 迁移](https://alembic.sqlalchemy.org/en/latest/autogenerate.html)。空库迁移成功后只初始化管理员，开放服务并启动单份巡检。Y40 不预置业务记录，其他验收使用独立测试库按需导入，重启不重复导入 | 首次连接结果、迁移版本、模拟数据版本和各表数量 |
| 授权查单 | 先用 Y11、Y12、Y22、Y26、Y29、Y33 验证两入口、权限、过期与乱序。模型 A、B 的接入验证独立记录 | 生效的条件和筛选版本、全量编号差异、脱敏工具记录 |
| 凭据与留存 | 在独立模拟环境切换账号、轮换模型密钥，并用可控时钟测试会话、预览和日志的到期边界 | 失效凭据无法再用，过期预览无法提交，过期数据清理结果与业务报告留存互不影响 |
| 性能试验 | 同一设备上用 1 万笔模拟订单，页长 20，预热后重复普通查单 30 次。记录首屏可操作时间中位数和第 95 百分位，后者先以 2 秒内为目标 | 硬件、网络、查询条件、原始耗时和失败次数。AI 任务另按第 3 节测量 |
| 故障与恢复 | 模拟模型中断、数据库重启、应用恢复。用独立模拟库验证备份恢复，核对订单数、报价版本、未结异常和毛利 | 普通履约是否可用，待办和通知是否重复，恢复前后数据差异 |
| 交付复演 | 在第二个干净环境按部署说明复演，逐项执行 Y01 至 Y40，包含完整首单和移动端界面 | 每项记录通过、失败或未验证，附证据与复测结果。缺凭证或环境时标明原因 |

### 查询对照实验（R16）

单独设置 30 项任务，单轮和多轮各 15 项。与普通查单的 30 次性能试验分开记录。每项任务事先标注角色、固定时刻、每轮目标、预期筛选条件、全量订单编号、允许的澄清和超时规则。预演与正式任务分开，交替安排普通页面和 AI 工作台的先后顺序。

从展示任务开始计时。筛选任务计至生效条件、总数和可操作首屏全部出现，指定订单任务计至对应详情打开。测试程序独立比对全量编号。记录操作者及熟练度、数据版本、模型与配置版本、提示词版本和每轮操作。两个入口各以 30 项为正确率分母，超时和失败计入分母。只在双方均正确的配对任务上比较耗时与操作次数，同时列出配对数和失败率。结论限于实际操作者和测试样本。

当前只完成技术决策与上游资料核对。依赖安装、构建、数据库迁移、真实模型调用、功能验收及对照实验均未执行。
