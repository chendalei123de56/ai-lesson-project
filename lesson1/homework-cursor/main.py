"""加密货币行情监控命令行工具。"""

import sys
import time
from datetime import datetime

import click

import database as db
from fetcher import FetchError, fetch_price


@click.group()
def cli():
    """加密货币行情监控工具 — 支持 Binance / CoinGecko 双数据源。"""
    db.init_db()


@cli.command()
@click.argument("symbol")
@click.option("--interval", "-i", default=60, show_default=True, help="轮询间隔（秒）")
@click.option(
    "--source",
    "-s",
    default="binance",
    type=click.Choice(["binance", "coingecko"], case_sensitive=False),
    show_default=True,
    help="数据源",
)
@click.option("--once", is_flag=True, help="只查询一次，不循环")
def watch(symbol, interval, source, once):
    """持续监控指定币种价格，写入数据库并在触发预警时告警。"""
    triggered_ids: set[int] = set()

    def _poll():
        try:
            result = fetch_price(symbol, source)
        except FetchError as e:
            click.echo(f"[错误] {e}", err=True)
            return

        now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        price_str = f"${result['price']:,.2f}"
        click.echo(f"[{now}] {result['symbol']} = {price_str} ({result['source']})")

        db.insert_price(result["symbol"], result["price"], result["source"])

        # 检查预警，同一轮监控中同一规则只告警一次
        alerts = db.check_alerts(result["symbol"], result["price"])
        for alert in alerts:
            if alert["id"] not in triggered_ids:
                triggered_ids.add(alert["id"])
                direction_cn = "高于" if alert["direction"] == "above" else "低于"
                click.echo(
                    f"\n⚠️  价格预警触发！{alert['symbol']} 当前价格 {price_str} "
                    f"已{direction_cn}阈值 ${alert['threshold']:,.2f} ({alert['direction']})\n"
                )

    _poll()
    if once:
        return

    try:
        while True:
            time.sleep(interval)
            _poll()
    except KeyboardInterrupt:
        click.echo("\n监控已停止。")


@cli.group()
def alert():
    """管理价格预警规则。"""


@alert.command("set")
@click.argument("symbol")
@click.option("--above", type=float, default=None, help="价格高于此值时告警")
@click.option("--below", type=float, default=None, help="价格低于此值时告警")
def alert_set(symbol, above, below):
    """设置一条价格预警规则。"""
    if above is None and below is None:
        click.echo("错误: 必须指定 --above 或 --below 其中之一。", err=True)
        sys.exit(1)
    if above is not None and below is not None:
        click.echo("错误: --above 和 --below 不能同时指定。", err=True)
        sys.exit(1)

    if above is not None:
        threshold, direction = above, "above"
    else:
        threshold, direction = below, "below"

    alert_id = db.add_alert(symbol, threshold, direction)
    direction_cn = "高于" if direction == "above" else "低于"
    click.echo(
        f"预警规则已添加 (ID={alert_id}): {symbol.upper()} 价格{direction_cn} "
        f"${threshold:,.2f} 时告警"
    )


@alert.command("list")
def alert_list():
    """列出所有预警规则。"""
    alerts = db.list_alerts()
    if not alerts:
        click.echo("暂无预警规则。")
        return

    click.echo(f"{'ID':<5} {'币种':<6} {'阈值':<15} {'方向':<8} {'启用':<6} {'创建时间'}")
    click.echo("-" * 60)
    for a in alerts:
        enabled = "是" if a["enabled"] else "否"
        direction = "above" if a["direction"] == "above" else "below"
        click.echo(
            f"{a['id']:<5} {a['symbol']:<6} ${a['threshold']:>12,.2f} "
            f"{direction:<8} {enabled:<6} {a['created_at']}"
        )


@alert.command("remove")
@click.argument("alert_id", type=int)
def alert_remove(alert_id):
    """删除指定 ID 的预警规则。"""
    if db.remove_alert(alert_id):
        click.echo(f"预警规则 ID={alert_id} 已删除。")
    else:
        click.echo(f"未找到 ID={alert_id} 的预警规则。", err=True)
        sys.exit(1)


@cli.command()
@click.argument("symbol")
@click.option("--limit", "-n", default=20, show_default=True, help="统计最近 N 条记录")
@click.option(
    "--source",
    "-s",
    default=None,
    type=click.Choice(["binance", "coingecko"], case_sensitive=False),
    help="按数据源筛选（可选）",
)
def stats(symbol, limit, source):
    """查询某币种过去 N 条记录的最高价、最低价、均价。"""
    result = db.get_stats(symbol, limit, source)

    if result["count"] == 0:
        click.echo(f"{symbol.upper()} 暂无价格记录，请先运行 watch 命令采集数据。")
        return

    source_hint = f" ({source})" if source else ""
    click.echo(f"\n{symbol.upper()} 最近 {result['count']} 条记录统计{source_hint}：")
    click.echo(f"  最高价: ${result['max']:,.2f}")
    click.echo(f"  最低价: ${result['min']:,.2f}")
    click.echo(f"  均价:   ${result['avg']:,.2f}")
    click.echo(f"  记录数: {result['count']}")


if __name__ == "__main__":
    cli()
