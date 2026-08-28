"""加密货币行情获取模块，支持 Binance 和 CoinGecko 双数据源。"""

import requests

# 支持的币种及其在各平台的标识映射
SYMBOL_MAP = {
    "BTC": {
        "binance": "BTCUSDT",
        "coingecko": "bitcoin",
    },
    "ETH": {
        "binance": "ETHUSDT",
        "coingecko": "ethereum",
    },
}

BINANCE_URL = "https://api.binance.com/api/v3/ticker/price"
COINGECKO_URL = "https://api.coingecko.com/api/v3/simple/price"

# 请求超时时间（秒）
REQUEST_TIMEOUT = 10


class FetchError(Exception):
    """行情获取失败时抛出的异常。"""


def _validate_symbol(symbol: str) -> str:
    """校验并标准化币种符号，返回大写形式。"""
    symbol = symbol.upper()
    if symbol not in SYMBOL_MAP:
        supported = ", ".join(SYMBOL_MAP.keys())
        raise FetchError(f"不支持的币种: {symbol}，当前支持: {supported}")
    return symbol


def _validate_source(source: str) -> str:
    """校验数据源名称。"""
    source = source.lower()
    if source not in ("binance", "coingecko"):
        raise FetchError(f"不支持的数据源: {source}，请使用 binance 或 coingecko")
    return source


def _fetch_from_binance(symbol: str) -> float:
    """从 Binance 获取指定币种价格。"""
    pair = SYMBOL_MAP[symbol]["binance"]
    try:
        resp = requests.get(
            BINANCE_URL,
            params={"symbol": pair},
            timeout=REQUEST_TIMEOUT,
        )
        resp.raise_for_status()
        data = resp.json()
        return float(data["price"])
    except requests.RequestException as e:
        raise FetchError(f"Binance API 请求失败 ({pair}): {e}") from e
    except (KeyError, ValueError, TypeError) as e:
        raise FetchError(f"Binance 响应解析失败 ({pair}): {e}") from e


def _fetch_from_coingecko(symbol: str) -> float:
    """从 CoinGecko 获取指定币种价格。"""
    coin_id = SYMBOL_MAP[symbol]["coingecko"]
    try:
        resp = requests.get(
            COINGECKO_URL,
            params={"ids": coin_id, "vs_currencies": "usd"},
            timeout=REQUEST_TIMEOUT,
        )
        resp.raise_for_status()
        data = resp.json()
        return float(data[coin_id]["usd"])
    except requests.RequestException as e:
        raise FetchError(f"CoinGecko API 请求失败 ({coin_id}): {e}") from e
    except (KeyError, ValueError, TypeError) as e:
        raise FetchError(f"CoinGecko 响应解析失败 ({coin_id}): {e}") from e


def fetch_price(symbol: str, source: str = "binance") -> dict:
    """
    获取指定币种的实时价格。

    参数:
        symbol: 币种符号，如 BTC、ETH
        source: 数据源，binance 或 coingecko

    返回:
        {"symbol": "BTC", "price": 95000.0, "source": "binance"}
    """
    symbol = _validate_symbol(symbol)
    source = _validate_source(source)

    if source == "binance":
        price = _fetch_from_binance(symbol)
    else:
        price = _fetch_from_coingecko(symbol)

    return {"symbol": symbol, "price": price, "source": source}
