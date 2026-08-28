# 加密货币行情监控工具

一个基于 Python 的命令行工具，用于实时监控加密货币价格、设置价格预警、持久化存储历史数据，并提供统计分析功能。支持 **Binance** 和 **CoinGecko** 双数据源，无需 API Key 即可使用。

## 功能特性

| 功能 | 说明 |
|------|------|
| 行情获取 | 从 Binance 或 CoinGecko 获取 BTC、ETH 等币种的实时 USD 价格 |
| 价格预警 | 设定价格阈值，突破时在终端输出告警信息 |
| 数据持久化 | 每次查询的价格自动存入本地 SQLite 数据库 |
| 统计查询 | 查询某币种过去 N 条记录的最高价、最低价、均价 |
| 命令行交互 | 通过 `watch`、`alert`、`stats` 三个子命令完成全部操作 |

## 项目结构

```
homework-cursor/
├── main.py           # CLI 入口，click 子命令注册
├── fetcher.py        # Binance / CoinGecko 行情获取
├── database.py       # SQLite 读写与统计
├── requirements.txt  # Python 依赖
├── README.md         # 项目说明文档
├── data/             # 运行时自动创建
│   └── crypto.db     # SQLite 数据库文件
└── .venv/            # Python 虚拟环境（本地开发用）
```

## 架构设计

```
┌─────────────────────────────────────────────────┐
│                   CLI 层 (main.py)               │
│         watch          alert          stats      │
└──────────┬──────────────┬──────────────┬─────────┘
           │              │              │
           ▼              ▼              ▼
┌─────────────────────────────────────────────────┐
│              核心模块                             │
│   fetcher.py                    database.py      │
│   (行情获取)                     (数据持久化)      │
└──────────┬──────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────────────┐
│              外部 API                             │
│         Binance API        CoinGecko API         │
└─────────────────────────────────────────────────┘
```

### 模块职责

- **`main.py`** — 命令行入口，基于 [click](https://click.palletsprojects.com/) 框架实现子命令路由，协调各模块完成业务逻辑
- **`fetcher.py`** — 封装 Binance 和 CoinGecko 的 HTTP 请求，统一返回 `{symbol, price, source}` 结构
- **`database.py`** — 管理 SQLite 数据库，负责价格记录的写入、统计查询，以及预警规则的增删查和触发检测

## 环境要求

- Python 3.10+
- 网络连接（访问 Binance / CoinGecko 公开 API）

## 安装

```bash
# 进入项目目录
cd lesson1/homework-cursor

# 创建并激活虚拟环境（推荐）
python3 -m venv .venv
source .venv/bin/activate        # Linux / macOS
# .venv\Scripts\activate         # Windows

# 安装依赖
pip install -r requirements.txt
```

### 依赖说明

| 包 | 版本 | 用途 |
|----|------|------|
| click | >= 8.1.0 | 命令行框架，实现子命令和参数解析 |
| requests | >= 2.31.0 | HTTP 请求，调用外部行情 API |
| sqlite3 | 标准库 | 本地数据库，无需额外安装 |

## 使用指南

### 查看帮助

```bash
python main.py --help
python main.py watch --help
python main.py alert --help
python main.py stats --help
```

### watch — 监控行情

持续或单次查询指定币种价格，自动写入数据库，并在触发预警时输出告警。

```bash
# 持续监控 BTC，每 60 秒查询一次（默认 Binance 数据源）
python main.py watch BTC

# 指定轮询间隔和数据源
python main.py watch BTC --interval 30 --source binance
python main.py watch ETH -i 30 -s coingecko

# 单次查询，不进入循环
python main.py watch BTC --once
python main.py watch ETH --once --source coingecko
```

**参数说明：**

| 参数 | 简写 | 默认值 | 说明 |
|------|------|--------|------|
| `symbol` | — | （必填） | 币种符号，如 BTC、ETH |
| `--interval` | `-i` | 60 | 轮询间隔（秒），仅持续监控时生效 |
| `--source` | `-s` | binance | 数据源：`binance` 或 `coingecko` |
| `--once` | — | false | 只查询一次，不循环 |

**输出示例：**

```
[2026-08-28 17:30:00] BTC = $79,377.99 (binance)
```

当价格触发预警规则时，会额外输出：

```
⚠️  价格预警触发！BTC 当前价格 $95,500.00 已高于阈值 $95,000.00 (above)
```

按 `Ctrl+C` 可优雅退出持续监控，终端会显示「监控已停止。」

### alert — 管理预警规则

设置、查看和删除价格预警规则。

```bash
# 设置预警：BTC 价格高于 $90,000 时告警
python main.py alert set BTC --above 90000

# 设置预警：ETH 价格低于 $3,000 时告警
python main.py alert set ETH --below 3000

# 列出所有预警规则
python main.py alert list

# 删除 ID 为 1 的预警规则
python main.py alert remove 1
```

**`alert set` 参数说明：**

| 参数 | 说明 |
|------|------|
| `symbol` | 币种符号（必填） |
| `--above` | 价格高于此值时触发告警（与 `--below` 二选一） |
| `--below` | 价格低于此值时触发告警（与 `--above` 二选一） |

**`alert list` 输出示例：**

```
ID    币种     阈值              方向       启用     创建时间
------------------------------------------------------------
1     BTC    $   90,000.00 above    是      2026-08-28 09:28:21
2     ETH    $    3,000.00 below    是      2026-08-28 09:30:00
```

### stats — 统计查询

查询某币种最近 N 条价格记录的最高价、最低价和均价。

```bash
# 查询 BTC 最近 20 条记录（默认）
python main.py stats BTC

# 指定记录条数
python main.py stats BTC --limit 50
python main.py stats ETH -n 100

# 按数据源筛选
python main.py stats BTC --limit 50 --source binance
python main.py stats ETH -n 100 -s coingecko
```

**参数说明：**

| 参数 | 简写 | 默认值 | 说明 |
|------|------|--------|------|
| `symbol` | — | （必填） | 币种符号 |
| `--limit` | `-n` | 20 | 统计最近 N 条记录 |
| `--source` | `-s` | 无 | 按数据源筛选（可选） |

**输出示例：**

```
BTC 最近 50 条记录统计：
  最高价: $96,200.00
  最低价: $94,100.00
  均价:   $95,350.00
  记录数: 50
```

若尚无价格记录，会提示：`BTC 暂无价格记录，请先运行 watch 命令采集数据。`

## 数据源

本项目支持两个公开 API，均无需注册或 API Key：

### Binance（默认）

- 接口：`GET https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT`
- 特点：响应速度快，数据来自交易所实时成交价
- 币种映射：BTC → `BTCUSDT`，ETH → `ETHUSDT`

### CoinGecko

- 接口：`GET https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd`
- 特点：聚合多交易所数据，免费额度有限（约 10–30 次/分钟）
- 币种映射：BTC → `bitcoin`，ETH → `ethereum`

通过 `--source` 参数切换数据源：

```bash
python main.py watch BTC --source binance     # 使用 Binance
python main.py watch BTC --source coingecko   # 使用 CoinGecko
```

## 数据库设计

数据库文件位于 `data/crypto.db`，首次运行任意命令时自动创建。

### price_records — 价格记录表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 自增主键 |
| symbol | TEXT | 币种符号，如 BTC |
| price | REAL | 价格（USD） |
| source | TEXT | 数据源：`binance` 或 `coingecko` |
| queried_at | TIMESTAMP | 查询时间 |

### alerts — 预警规则表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 自增主键 |
| symbol | TEXT | 币种符号 |
| threshold | REAL | 预警阈值（USD） |
| direction | TEXT | 触发方向：`above`（高于）或 `below`（低于） |
| enabled | INTEGER | 是否启用：1=启用，0=禁用 |
| created_at | TIMESTAMP | 规则创建时间 |

## 典型使用流程

```bash
# 1. 激活环境并安装依赖
source .venv/bin/activate
pip install -r requirements.txt

# 2. 设置预警规则
python main.py alert set BTC --above 90000
python main.py alert set ETH --below 2500

# 3. 查看已设置的规则
python main.py alert list

# 4. 开始持续监控（另开终端窗口）
python main.py watch BTC -i 30 --source binance

# 5. 查询历史统计
python main.py stats BTC --limit 50
python main.py stats ETH -n 20 --source coingecko
```

## 扩展指南

### 添加新币种

在 `fetcher.py` 的 `SYMBOL_MAP` 字典中增加映射即可：

```python
SYMBOL_MAP = {
    "BTC": {"binance": "BTCUSDT", "coingecko": "bitcoin"},
    "ETH": {"binance": "ETHUSDT", "coingecko": "ethereum"},
    "SOL": {"binance": "SOLUSDT", "coingecko": "solana"},  # 新增
}
```

添加后即可直接使用：

```bash
python main.py watch SOL --once
python main.py alert set SOL --above 200
```

### 修改数据库路径

在 `database.py` 中修改 `DB_PATH` 变量：

```python
DB_DIR = Path(__file__).parent / "data"
DB_PATH = DB_DIR / "crypto.db"
```

## 错误处理

| 场景 | 行为 |
|------|------|
| API 请求失败（网络超时、服务不可用） | `watch` 模式打印错误信息，等待下一轮继续；不中断监控循环 |
| 不支持的币种或数据源 | 抛出 `FetchError`，终端显示中文错误提示 |
| 预警规则参数错误 | `alert set` 缺少 `--above`/`--below` 或两者同时指定时，退出并提示 |
| 删除不存在的预警规则 | `alert remove` 提示未找到，以 exit code 1 退出 |
| 用户中断监控 | 捕获 `Ctrl+C`，打印「监控已停止。」后正常退出 |

### 预警去重机制

在持续 `watch` 模式下，同一条预警规则在同一轮监控中只会在**首次突破**时输出告警，避免重复刷屏。重新启动 `watch` 后会重置去重状态。

## 注意事项

1. **网络依赖**：工具需要访问 Binance 和 CoinGecko 的公开 API，请确保网络畅通
2. **CoinGecko 限流**：免费 API 有请求频率限制，高频监控建议使用 Binance 数据源
3. **数据精度**：价格为各 API 返回的实时报价，不同数据源之间可能存在微小差异
4. **本地存储**：所有数据存储在本地 `data/crypto.db`，删除该文件将清空全部历史记录和预警规则
5. **非投资建议**：本工具仅供学习和个人监控使用，不构成任何投资建议

## 许可证

本项目为课程作业示例，仅供学习参考。
