"""SQLite 数据库模块，负责价格记录持久化与预警规则管理。"""

import sqlite3
from datetime import datetime
from pathlib import Path

# 数据库文件路径
DB_DIR = Path(__file__).parent / "data"
DB_PATH = DB_DIR / "crypto.db"


def _get_connection() -> sqlite3.Connection:
    """获取数据库连接，自动创建 data 目录。"""
    DB_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """初始化数据库，创建所需的表。"""
    conn = _get_connection()
    try:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS price_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                symbol TEXT NOT NULL,
                price REAL NOT NULL,
                source TEXT NOT NULL,
                queried_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                symbol TEXT NOT NULL,
                threshold REAL NOT NULL,
                direction TEXT NOT NULL CHECK(direction IN ('above', 'below')),
                enabled INTEGER DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)
        conn.commit()
    finally:
        conn.close()


def insert_price(symbol: str, price: float, source: str) -> None:
    """写入一条价格记录。"""
    conn = _get_connection()
    try:
        conn.execute(
            "INSERT INTO price_records (symbol, price, source, queried_at) VALUES (?, ?, ?, ?)",
            (symbol.upper(), price, source, datetime.now().isoformat()),
        )
        conn.commit()
    finally:
        conn.close()


def get_stats(symbol: str, limit: int = 20, source: str | None = None) -> dict:
    """
    查询某币种最近 N 条记录的价格统计。

    返回: {"max": float, "min": float, "avg": float, "count": int}
    若无记录则各值为 None，count 为 0。
    """
    conn = _get_connection()
    try:
        if source:
            rows = conn.execute(
                """
                SELECT price FROM price_records
                WHERE symbol = ? AND source = ?
                ORDER BY id DESC LIMIT ?
                """,
                (symbol.upper(), source.lower(), limit),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT price FROM price_records
                WHERE symbol = ?
                ORDER BY id DESC LIMIT ?
                """,
                (symbol.upper(), limit),
            ).fetchall()

        if not rows:
            return {"max": None, "min": None, "avg": None, "count": 0}

        prices = [row["price"] for row in rows]
        return {
            "max": max(prices),
            "min": min(prices),
            "avg": sum(prices) / len(prices),
            "count": len(prices),
        }
    finally:
        conn.close()


def add_alert(symbol: str, threshold: float, direction: str) -> int:
    """添加一条预警规则，返回新记录的 ID。"""
    conn = _get_connection()
    try:
        cursor = conn.execute(
            "INSERT INTO alerts (symbol, threshold, direction) VALUES (?, ?, ?)",
            (symbol.upper(), threshold, direction),
        )
        conn.commit()
        return cursor.lastrowid
    finally:
        conn.close()


def list_alerts() -> list[dict]:
    """列出所有预警规则。"""
    conn = _get_connection()
    try:
        rows = conn.execute(
            "SELECT id, symbol, threshold, direction, enabled, created_at FROM alerts ORDER BY id"
        ).fetchall()
        return [dict(row) for row in rows]
    finally:
        conn.close()


def remove_alert(alert_id: int) -> bool:
    """删除指定 ID 的预警规则，返回是否删除成功。"""
    conn = _get_connection()
    try:
        cursor = conn.execute("DELETE FROM alerts WHERE id = ?", (alert_id,))
        conn.commit()
        return cursor.rowcount > 0
    finally:
        conn.close()


def check_alerts(symbol: str, current_price: float) -> list[dict]:
    """
    检查当前价格是否触发任何启用的预警规则。

    返回触发的预警列表，每条包含 id、symbol、threshold、direction。
    """
    conn = _get_connection()
    try:
        rows = conn.execute(
            """
            SELECT id, symbol, threshold, direction
            FROM alerts
            WHERE symbol = ? AND enabled = 1
            """,
            (symbol.upper(),),
        ).fetchall()

        triggered = []
        for row in rows:
            if row["direction"] == "above" and current_price >= row["threshold"]:
                triggered.append(dict(row))
            elif row["direction"] == "below" and current_price <= row["threshold"]:
                triggered.append(dict(row))
        return triggered
    finally:
        conn.close()
