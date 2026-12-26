"""Public delayed market data via Yahoo Finance & AMFI/mfapi.in - High-Performance Cache Architecture."""

import logging
import math
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta

import httpx
from app.supabase_client import get_supabase

logger = logging.getLogger(__name__)

# L1 In-Memory RAM Cache for sub-millisecond API responses
_MEMORY_CACHE: dict = {}
_MEMORY_CACHE_TIME: dict = {}
_CACHE_TTL_SECONDS = 60.0  # RAM cache TTL

_refresh_lock = threading.Lock()
_cache_lock = threading.Lock()
_last_refresh_started = 0.0


def _trigger_background_refresh():
    """Trigger background refresh in a non-blocking daemon thread."""
    global _last_refresh_started
    now = time.time()

    with _refresh_lock:
        if now - _last_refresh_started > 60:
            _last_refresh_started = now
            logger.info("Triggering async background market cache refresh...")
            threading.Thread(target=refresh_market_cache, daemon=True).start()


def _get_default_summary() -> dict:
    """Fast fallback data for cold boots before external refresh completes."""
    cfg = get_regional_market_config("india")
    return {
        "indices": cfg["indices"],
        "sectors": cfg["sectors"],
        "stocks": cfg["stocks"],
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }


def get_regional_market_config(region: str = "india") -> dict:
    reg = (region or "india").lower().strip()
    if reg == "us":
        return {
            "region": "us",
            "currency": "$",
            "currency_code": "USD",
            "indices": [
                {"symbol": "^GSPC", "name": "S&P 500", "short": "S&P 500", "price": 5464.60, "change": 32.40, "change_pct": 0.60},
                {"symbol": "^IXIC", "name": "Nasdaq Composite", "short": "NASDAQ", "price": 17689.30, "change": 142.10, "change_pct": 0.81},
                {"symbol": "^DJI", "name": "Dow Jones Industrial", "short": "DOW JONES", "price": 39150.30, "change": 115.80, "change_pct": 0.30},
            ],
            "sectors": [
                {"symbol": "XLK", "name": "Technology", "short": "TECH", "price": 224.50, "change": 2.80, "change_pct": 1.26},
                {"symbol": "XLV", "name": "Healthcare", "short": "HEALTHCARE", "price": 145.20, "change": 0.85, "change_pct": 0.59},
                {"symbol": "XLF", "name": "Financials", "short": "FINANCIALS", "price": 42.80, "change": 0.35, "change_pct": 0.82},
                {"symbol": "XLY", "name": "Consumer Cyclical", "short": "CONSUMER", "price": 182.40, "change": 1.90, "change_pct": 1.05},
                {"symbol": "XLE", "name": "Energy", "short": "ENERGY", "price": 89.60, "change": -0.45, "change_pct": -0.50},
                {"symbol": "XLI", "name": "Industrials", "short": "INDUSTRIALS", "price": 124.10, "change": 0.95, "change_pct": 0.77},
            ],
            "stocks": [
                {"symbol": "AAPL", "name": "Apple Inc.", "short": "APPLE", "price": 224.50, "change": 2.80, "change_pct": 1.26},
                {"symbol": "MSFT", "name": "Microsoft Corp", "short": "MICROSOFT", "price": 448.20, "change": 4.10, "change_pct": 0.92},
                {"symbol": "NVDA", "name": "NVIDIA Corporation", "short": "NVIDIA", "price": 122.80, "change": 3.40, "change_pct": 2.85},
                {"symbol": "GOOGL", "name": "Alphabet Inc.", "short": "GOOGL", "price": 182.40, "change": 1.90, "change_pct": 1.05},
                {"symbol": "AMZN", "name": "Amazon.com Inc.", "short": "AMAZON", "price": 186.10, "change": 2.20, "change_pct": 1.20},
                {"symbol": "META", "name": "Meta Platforms", "short": "META", "price": 492.50, "change": 7.40, "change_pct": 1.52},
                {"symbol": "TSLA", "name": "Tesla Inc.", "short": "TESLA", "price": 218.60, "change": 5.80, "change_pct": 2.72},
                {"symbol": "BRK-B", "name": "Berkshire Hathaway", "short": "BERKSHIRE", "price": 445.20, "change": 2.10, "change_pct": 0.47},
                {"symbol": "LLY", "name": "Eli Lilly & Co", "short": "ELI LILLY", "price": 948.10, "change": 12.40, "change_pct": 1.33},
                {"symbol": "JPM", "name": "JPMorgan Chase", "short": "JPMORGAN", "price": 214.80, "change": 1.85, "change_pct": 0.87},
            ]
        }
    elif reg == "europe":
        return {
            "region": "europe",
            "currency": "€",
            "currency_code": "EUR",
            "indices": [
                {"symbol": "^FTSE", "name": "FTSE 100 (UK)", "short": "FTSE 100", "price": 8245.30, "change": 45.20, "change_pct": 0.55},
                {"symbol": "^GDAXI", "name": "DAX 40 (Germany)", "short": "DAX 40", "price": 18210.50, "change": 112.40, "change_pct": 0.62},
                {"symbol": "^FCHI", "name": "CAC 40 (France)", "short": "CAC 40", "price": 7650.80, "change": 38.60, "change_pct": 0.51},
            ],
            "sectors": [
                {"symbol": "EXXT.DE", "name": "EU Tech", "short": "EU TECH", "price": 112.40, "change": 1.45, "change_pct": 1.31},
                {"symbol": "EXV1.DE", "name": "EU Banks", "short": "EU BANKS", "price": 24.50, "change": 0.22, "change_pct": 0.91},
                {"symbol": "EXV4.DE", "name": "EU Health", "short": "EU HEALTH", "price": 98.60, "change": 0.75, "change_pct": 0.77},
                {"symbol": "SHEL.L", "name": "EU Energy", "short": "EU ENERGY", "price": 2845.00, "change": 32.00, "change_pct": 1.14},
                {"symbol": "MC.PA", "name": "EU Luxury", "short": "LUXURY", "price": 720.40, "change": 8.20, "change_pct": 1.15},
                {"symbol": "SIE.DE", "name": "EU Industrial", "short": "INDUSTRIAL", "price": 174.50, "change": 1.90, "change_pct": 1.10},
            ],
            "stocks": [
                {"symbol": "ASML.AS", "name": "ASML Holding NV", "short": "ASML", "price": 845.20, "change": 14.50, "change_pct": 1.74},
                {"symbol": "MC.PA", "name": "LVMH Moët Hennessy", "short": "LVMH", "price": 720.40, "change": 8.20, "change_pct": 1.15},
                {"symbol": "SAP.DE", "name": "SAP SE", "short": "SAP", "price": 195.80, "change": 2.40, "change_pct": 1.24},
                {"symbol": "SHEL.L", "name": "Shell PLC", "short": "SHELL", "price": 2845.00, "change": 32.00, "change_pct": 1.14},
                {"symbol": "NVO", "name": "Novo Nordisk A/S", "short": "NOVO NORDISK", "price": 134.20, "change": 2.10, "change_pct": 1.59},
                {"symbol": "NESN.SW", "name": "Nestlé S.A.", "short": "NESTLE", "price": 92.40, "change": 0.85, "change_pct": 0.93},
                {"symbol": "AZN.L", "name": "AstraZeneca PLC", "short": "ASTRAZENECA", "price": 12450.00, "change": 140.00, "change_pct": 1.14},
                {"symbol": "TTE.PA", "name": "TotalEnergies SE", "short": "TOTALENERGIES", "price": 62.80, "change": 0.75, "change_pct": 1.21},
                {"symbol": "SIE.DE", "name": "Siemens AG", "short": "SIEMENS", "price": 174.50, "change": 1.90, "change_pct": 1.10},
                {"symbol": "HSBA.L", "name": "HSBC Holdings PLC", "short": "HSBC", "price": 684.20, "change": 5.40, "change_pct": 0.80},
            ]
        }
    elif reg == "china":
        return {
            "region": "china",
            "currency": "HK$",
            "currency_code": "HKD",
            "indices": [
                {"symbol": "^HSI", "name": "Hang Seng Index", "short": "HANG SENG", "price": 17850.40, "change": 185.20, "change_pct": 1.05},
                {"symbol": "000001.SS", "name": "Shanghai Composite", "short": "SHANGHAI", "price": 2980.60, "change": 18.40, "change_pct": 0.62},
                {"symbol": "399300.SZ", "name": "CSI 300 Index", "short": "CSI 300", "price": 3480.20, "change": 26.50, "change_pct": 0.77},
            ],
            "sectors": [
                {"symbol": "3690.HK", "name": "China Consumer", "short": "CONSUMER", "price": 124.60, "change": 2.90, "change_pct": 2.38},
                {"symbol": "0700.HK", "name": "China Tech", "short": "TECH", "price": 382.40, "change": 6.80, "change_pct": 1.81},
                {"symbol": "1211.HK", "name": "China EV & Auto", "short": "EV AUTO", "price": 242.80, "change": 4.50, "change_pct": 1.89},
                {"symbol": "1398.HK", "name": "China Banking", "short": "BANKING", "price": 4.55, "change": 0.05, "change_pct": 1.11},
                {"symbol": "2318.HK", "name": "China Insurance", "short": "INSURANCE", "price": 36.80, "change": 0.60, "change_pct": 1.66},
                {"symbol": "9988.HK", "name": "E-Commerce", "short": "E-COMMERCE", "price": 78.50, "change": 1.40, "change_pct": 1.82},
            ],
            "stocks": [
                {"symbol": "0700.HK", "name": "Tencent Holdings", "short": "TENCENT", "price": 382.40, "change": 6.80, "change_pct": 1.81},
                {"symbol": "9988.HK", "name": "Alibaba Group", "short": "ALIBABA", "price": 78.50, "change": 1.40, "change_pct": 1.82},
                {"symbol": "3690.HK", "name": "Meituan", "short": "MEITUAN", "price": 124.60, "change": 2.90, "change_pct": 2.38},
                {"symbol": "1211.HK", "name": "BYD Company", "short": "BYD", "price": 242.80, "change": 4.50, "change_pct": 1.89},
                {"symbol": "9888.HK", "name": "Baidu Inc", "short": "BAIDU", "price": 89.20, "change": 1.80, "change_pct": 2.06},
                {"symbol": "9618.HK", "name": "JD.com Inc", "short": "JD.COM", "price": 108.40, "change": 2.10, "change_pct": 1.98},
                {"symbol": "9999.HK", "name": "NetEase Inc", "short": "NETEASE", "price": 142.50, "change": 2.80, "change_pct": 2.00},
                {"symbol": "1810.HK", "name": "Xiaomi Corp", "short": "XIAOMI", "price": 17.40, "change": 0.35, "change_pct": 2.05},
                {"symbol": "1398.HK", "name": "ICBC Bank", "short": "ICBC", "price": 4.55, "change": 0.05, "change_pct": 1.11},
                {"symbol": "2318.HK", "name": "Ping An Insurance", "short": "PING AN", "price": 36.80, "change": 0.60, "change_pct": 1.66},
            ]
        }
    elif reg == "japan":
        return {
            "region": "japan",
            "currency": "¥",
            "currency_code": "JPY",
            "indices": [
                {"symbol": "^N225", "name": "Nikkei 225", "short": "NIKKEI 225", "price": 38650.20, "change": 420.50, "change_pct": 1.10},
                {"symbol": "1306.T", "name": "TOPIX Core 30", "short": "TOPIX 30", "price": 2720.40, "change": 24.80, "change_pct": 0.92},
                {"symbol": "1591.T", "name": "JPX-Nikkei 400", "short": "JPX 400", "price": 24500.10, "change": 210.30, "change_pct": 0.87},
            ],
            "sectors": [
                {"symbol": "7203.T", "name": "Automotive", "short": "AUTOMOTIVE", "price": 3150.00, "change": 45.00, "change_pct": 1.45},
                {"symbol": "6758.T", "name": "Electronics", "short": "ELECTRONICS", "price": 13850.00, "change": 180.00, "change_pct": 1.32},
                {"symbol": "8035.T", "name": "Semiconductors", "short": "SEMICON", "price": 28900.00, "change": 420.00, "change_pct": 1.47},
                {"symbol": "8306.T", "name": "Financial Services", "short": "FINANCIALS", "price": 1620.00, "change": 22.00, "change_pct": 1.38},
                {"symbol": "9984.T", "name": "Telecommunications", "short": "TELECOM", "price": 9450.00, "change": 140.00, "change_pct": 1.50},
                {"symbol": "6861.T", "name": "Industrial Automation", "short": "AUTOMATION", "price": 68400.00, "change": 850.00, "change_pct": 1.26},
            ],
            "stocks": [
                {"symbol": "7203.T", "name": "Toyota Motor Corp", "short": "TOYOTA", "price": 3150.00, "change": 45.00, "change_pct": 1.45},
                {"symbol": "6758.T", "name": "Sony Group Corp", "short": "SONY", "price": 13850.00, "change": 180.00, "change_pct": 1.32},
                {"symbol": "8306.T", "name": "Mitsubishi UFJ Financial", "short": "MUFG", "price": 1620.00, "change": 22.00, "change_pct": 1.38},
                {"symbol": "9984.T", "name": "SoftBank Group Corp", "short": "SOFTBANK", "price": 9450.00, "change": 140.00, "change_pct": 1.50},
                {"symbol": "6861.T", "name": "Keyence Corp", "short": "KEYENCE", "price": 68400.00, "change": 850.00, "change_pct": 1.26},
                {"symbol": "8035.T", "name": "Tokyo Electron Ltd", "short": "TOKYO ELECTRON", "price": 28900.00, "change": 420.00, "change_pct": 1.47},
                {"symbol": "9983.T", "name": "Fast Retailing (Uniqlo)", "short": "FAST RETAILING", "price": 43500.00, "change": 580.00, "change_pct": 1.35},
                {"symbol": "7267.T", "name": "Honda Motor Co", "short": "HONDA", "price": 1680.00, "change": 21.00, "change_pct": 1.27},
                {"symbol": "4063.T", "name": "Shin-Etsu Chemical", "short": "SHIN-ETSU", "price": 6250.00, "change": 85.00, "change_pct": 1.38},
                {"symbol": "7974.T", "name": "Nintendo Co Ltd", "short": "NINTENDO", "price": 8150.00, "change": 95.00, "change_pct": 1.18},
            ]
        }
    elif reg == "arab":
        return {
            "region": "arab",
            "currency": "SAR",
            "currency_code": "SAR",
            "indices": [
                {"symbol": "^TASI.SR", "name": "Tadawul All Share (Saudi)", "short": "TASI SAUDI", "price": 11650.40, "change": 85.20, "change_pct": 0.74},
                {"symbol": "1120.SR", "name": "Al Rajhi Banking Index", "short": "RAJHI INDEX", "price": 84.50, "change": 1.10, "change_pct": 1.32},
                {"symbol": "2222.SR", "name": "Saudi Aramco Index", "short": "ARAMCO INDEX", "price": 28.15, "change": 0.35, "change_pct": 1.26},
            ],
            "sectors": [
                {"symbol": "2222.SR", "name": "Energy & Oil", "short": "ENERGY OIL", "price": 28.15, "change": 0.35, "change_pct": 1.26},
                {"symbol": "1120.SR", "name": "Banking & Finance", "short": "GULF BANKS", "price": 84.50, "change": 1.10, "change_pct": 1.32},
                {"symbol": "2010.SR", "name": "Petrochemicals", "short": "PETROCHEM", "price": 76.40, "change": 0.90, "change_pct": 1.19},
                {"symbol": "1211.SR", "name": "Mining & Metals", "short": "MINING", "price": 45.20, "change": 0.60, "change_pct": 1.35},
                {"symbol": "7010.SR", "name": "Telecom & Infra", "short": "TELECOM", "price": 41.20, "change": 0.50, "change_pct": 1.23},
                {"symbol": "2280.SR", "name": "Food & FMCG", "short": "FOOD FMCG", "price": 58.40, "change": 0.70, "change_pct": 1.21},
            ],
            "stocks": [
                {"symbol": "2222.SR", "name": "Saudi Aramco", "short": "ARAMCO", "price": 28.15, "change": 0.35, "change_pct": 1.26},
                {"symbol": "1120.SR", "name": "Al Rajhi Bank", "short": "AL RAJHI", "price": 84.50, "change": 1.10, "change_pct": 1.32},
                {"symbol": "1180.SR", "name": "Saudi National Bank (SNB)", "short": "SNB BANK", "price": 38.20, "change": 0.45, "change_pct": 1.19},
                {"symbol": "2010.SR", "name": "SABIC Petrochemicals", "short": "SABIC", "price": 76.40, "change": 0.90, "change_pct": 1.19},
                {"symbol": "7010.SR", "name": "STC Saudi Telecom", "short": "STC TELECOM", "price": 41.20, "change": 0.50, "change_pct": 1.23},
                {"symbol": "1150.SR", "name": "Alinma Bank", "short": "ALINMA", "price": 34.50, "change": 0.40, "change_pct": 1.17},
                {"symbol": "1211.SR", "name": "Ma'aden Mining Co", "short": "MA'ADEN", "price": 45.20, "change": 0.60, "change_pct": 1.35},
                {"symbol": "2280.SR", "name": "Almarai Co", "short": "ALMARAI", "price": 58.40, "change": 0.70, "change_pct": 1.21},
                {"symbol": "4190.SR", "name": "Jarir Marketing Co", "short": "JARIR", "price": 14.80, "change": 0.15, "change_pct": 1.02},
                {"symbol": "2380.SR", "name": "Petro Rabigh", "short": "RABIGH", "price": 8.90, "change": 0.10, "change_pct": 1.14},
            ]
        }
    else: # Default India
        return {
            "region": "india",
            "currency": "₹",
            "currency_code": "INR",
            "indices": [
                {"symbol": "^NSEI", "name": "Nifty 50", "short": "NIFTY 50", "price": 23767.45, "change": 142.15, "change_pct": 0.60},
                {"symbol": "^BSESN", "name": "Sensex", "short": "SENSEX", "price": 76059.77, "change": 412.40, "change_pct": 0.55},
                {"symbol": "^NSEBANK", "name": "Nifty Bank", "short": "BANK NIFTY", "price": 51240.10, "change": 185.30, "change_pct": 0.36},
            ],
            "sectors": [
                {"symbol": "^CNXIT", "name": "IT & Tech", "short": "IT", "price": 38450.20, "change": 420.50, "change_pct": 1.10},
                {"symbol": "^NSEBANK", "name": "Banking", "short": "BANKING", "price": 51240.10, "change": 185.30, "change_pct": 0.36},
                {"symbol": "^CNXPHARMA", "name": "Pharma", "short": "PHARMA", "price": 19200.40, "change": 140.20, "change_pct": 0.73},
                {"symbol": "^CNXAUTO", "name": "Automobile", "short": "AUTO", "price": 22150.80, "change": -110.40, "change_pct": -0.50},
                {"symbol": "^CNXFMCG", "name": "FMCG", "short": "FMCG", "price": 55400.10, "change": 210.30, "change_pct": 0.38},
                {"symbol": "^CNXENERGY", "name": "Energy", "short": "ENERGY", "price": 39100.50, "change": 380.10, "change_pct": 0.98},
                {"symbol": "^CNXMETAL", "name": "Metals", "short": "METAL", "price": 8950.60, "change": 95.40, "change_pct": 1.08},
                {"symbol": "^CNXFIN", "name": "Financial Services", "short": "FINANCIAL", "price": 23400.20, "change": 115.60, "change_pct": 0.50},
            ],
            "stocks": [
                {"symbol": "RELIANCE.NS", "name": "Reliance Industries", "short": "RELIANCE", "price": 2980.50, "change": 54.20, "change_pct": 1.85},
                {"symbol": "TCS.NS", "name": "Tata Consultancy Services", "short": "TCS", "price": 3850.20, "change": -46.80, "change_pct": -1.20},
                {"symbol": "HDFCBANK.NS", "name": "HDFC Bank", "short": "HDFC BANK", "price": 1650.80, "change": 34.00, "change_pct": 2.10},
                {"symbol": "INFY.NS", "name": "Infosys", "short": "INFOSYS", "price": 1520.40, "change": -14.60, "change_pct": -0.95},
                {"symbol": "ICICIBANK.NS", "name": "ICICI Bank", "short": "ICICI BANK", "price": 1120.60, "change": 16.00, "change_pct": 1.45},
                {"symbol": "BHARTIARTL.NS", "name": "Bharti Airtel", "short": "BHARTIARTL", "price": 1420.30, "change": 22.10, "change_pct": 1.58},
                {"symbol": "SBIN.NS", "name": "State Bank of India", "short": "SBIN", "price": 845.50, "change": 9.40, "change_pct": 1.12},
                {"symbol": "LT.NS", "name": "Larsen & Toubro", "short": "L&T", "price": 3650.00, "change": 42.50, "change_pct": 1.18},
                {"symbol": "ITC.NS", "name": "ITC Limited", "short": "ITC", "price": 435.20, "change": -2.10, "change_pct": -0.48},
                {"symbol": "HINDUNILVR.NS", "name": "Hindustan Unilever", "short": "HINDUNILVR", "price": 2450.60, "change": 18.20, "change_pct": 0.75},
            ]
        }


def _sanitize_obj(obj):
    """Recursively sanitize dict/list objects to ensure no NaN or Infinity float values breaking JSON response."""
    if isinstance(obj, dict):
        return {k: _sanitize_obj(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [_sanitize_obj(v) for v in obj]
    elif isinstance(obj, float):
        if math.isnan(obj) or math.isinf(obj):
            return 0.0
        return obj
    return obj


def get_market_summary(region: str = "india") -> dict:
    """Read cached regional market summary (RAM -> Supabase -> Fast Fallback). Non-blocking."""
    reg = (region or "india").lower().strip()
    cache_key = f"summary_{reg}"
    now = time.time()
    with _cache_lock:
        if cache_key in _MEMORY_CACHE and (now - _MEMORY_CACHE_TIME.get(cache_key, 0) < _CACHE_TTL_SECONDS):
            return _MEMORY_CACHE[cache_key]

    data = None
    needs_refresh = False
    try:
        supabase = get_supabase()
        res = supabase.from_table("market_cache").eq("key", cache_key).select().execute(timeout=1.5)
        if res.data and len(res.data) > 0:
            row = res.data[0]
            data = row.get("data", {})
            updated_at_str = row.get("updated_at")
            if updated_at_str:
                try:
                    updated_at = datetime.fromisoformat(updated_at_str.replace("Z", "+00:00"))
                    if datetime.now(timezone.utc) - updated_at > timedelta(minutes=15):
                        needs_refresh = True
                except Exception:
                    needs_refresh = True
            else:
                needs_refresh = True
        else:
            needs_refresh = True
    except Exception as e:
        logger.error(f"Error reading summary for region {reg} from DB cache: {e}")
        needs_refresh = True

    if data and isinstance(data, dict) and data.get("indices") and len(data["indices"]) > 0:
        sanitized = _sanitize_obj(data)
    else:
        cfg = get_regional_market_config(reg)
        sanitized = _sanitize_obj({
            "region": cfg.get("region", reg),
            "currency": cfg.get("currency", "₹"),
            "currency_code": cfg.get("currency_code", "INR"),
            "indices": cfg["indices"],
            "sectors": cfg["sectors"],
            "stocks": cfg["stocks"],
            "updated_at": datetime.now(timezone.utc).isoformat(),
        })
        needs_refresh = True

    with _cache_lock:
        _MEMORY_CACHE[cache_key] = sanitized
        _MEMORY_CACHE_TIME[cache_key] = now

    if needs_refresh:
        _trigger_background_refresh()

    return sanitized


def get_indices() -> list[dict]:
    """Returns Nifty 50 and Sensex from cached market summary."""
    summary = get_market_summary()
    if summary and "indices" in summary:
        return [idx for idx in summary["indices"] if idx["short"] in ("NIFTY 50", "SENSEX")]
    return []


def _get_default_top_funds() -> list[dict]:
    return [
        {"code": "122639", "name": "Parag Parikh Flexi Cap Fund - Direct Growth", "category": "Flexi Cap", "fund_house": "PPFAS Mutual Fund", "nav": 95.64, "change": -0.68, "change_pct": -0.71, "return_1y": 0.3, "return_3y": 11.2, "aum": "62,500 Cr", "nav_date": "24-12-2026"},
        {"code": "118989", "name": "HDFC Mid Cap Fund - Direct Growth", "category": "Mid Cap", "fund_house": "HDFC Mutual Fund", "nav": 230.81, "change": -2.43, "change_pct": -1.04, "return_1y": 3.3, "return_3y": 13.4, "aum": "60,200 Cr", "nav_date": "24-12-2026"},
        {"code": "118778", "name": "Nippon India Small Cap Fund - Direct Growth", "category": "Small Cap", "fund_house": "Nippon India Mutual Fund", "nav": 204.82, "change": -1.07, "change_pct": -0.52, "return_1y": 9.6, "return_3y": 10.6, "aum": "46,300 Cr", "nav_date": "24-12-2026"},
        {"code": "120823", "name": "Quant Multi Cap Fund (Active) - Direct Growth", "category": "Multi Cap", "fund_house": "quant Mutual Fund", "nav": 707.99, "change": -2.0, "change_pct": -0.28, "return_1y": 5.8, "return_3y": 5.7, "aum": "9,800 Cr", "nav_date": "24-12-2026"},
        {"code": "119598", "name": "SBI Large Cap Fund (Bluechip) - Direct Growth", "category": "Large Cap", "fund_house": "SBI Mutual Fund", "nav": 108.04, "change": -0.77, "change_pct": -0.71, "return_1y": 1.2, "return_3y": 8.8, "aum": "43,800 Cr", "nav_date": "24-12-2026"},
        {"code": "120503", "name": "Axis ELSS Tax Saver Fund - Direct Growth", "category": "ELSS (Tax Saver)", "fund_house": "Axis Mutual Fund", "nav": 118.06, "change": -1.01, "change_pct": -0.85, "return_1y": 6.7, "return_3y": 10.7, "aum": "34,100 Cr", "nav_date": "24-12-2026"},
        {"code": "119835", "name": "SBI Contra Fund - Direct Growth", "category": "Contra Equity", "fund_house": "SBI Mutual Fund", "nav": 417.6, "change": -2.66, "change_pct": -0.63, "return_1y": -4.1, "return_3y": 7.9, "aum": "29,400 Cr", "nav_date": "24-12-2026"},
        {"code": "118825", "name": "Mirae Asset Large Cap Fund - Direct Growth", "category": "Large Cap", "fund_house": "Mirae Asset Mutual Fund", "nav": 133.42, "change": -1.37, "change_pct": -1.02, "return_1y": -0.1, "return_3y": 8.7, "aum": "38,200 Cr", "nav_date": "24-12-2026"},
        {"code": "120586", "name": "ICICI Prudential Large Cap Fund (Bluechip) - Direct Growth", "category": "Large Cap", "fund_house": "ICICI Prudential Mutual Fund", "nav": 123.83, "change": -1.18, "change_pct": -0.94, "return_1y": -2.5, "return_3y": 9.3, "aum": "42,100 Cr", "nav_date": "24-12-2026"},
        {"code": "119775", "name": "Kotak Mid Cap Fund (Emerging Equity) - Direct Growth", "category": "Mid Cap", "fund_house": "Kotak Mahindra Mutual Fund", "nav": 163.46, "change": -1.59, "change_pct": -0.96, "return_1y": 2.6, "return_3y": 13.2, "aum": "37,600 Cr", "nav_date": "24-12-2026"},
        {"code": "120828", "name": "Quant Small Cap Fund - Direct Growth", "category": "Small Cap", "fund_house": "quant Mutual Fund", "nav": 307.47, "change": -0.72, "change_pct": -0.23, "return_1y": 12.0, "return_3y": 11.3, "aum": "17,200 Cr", "nav_date": "24-12-2026"},
        {"code": "145206", "name": "Tata Small Cap Fund - Direct Growth", "category": "Small Cap", "fund_house": "Tata Mutual Fund", "nav": 41.52, "change": -0.14, "change_pct": -0.34, "return_1y": 0.0, "return_3y": 6.0, "aum": "6,100 Cr", "nav_date": "24-12-2026"},
        {"code": "119065", "name": "HDFC Index S&P BSE Sensex Fund - Direct Growth", "category": "Index Fund", "fund_house": "HDFC Mutual Fund", "nav": 787.04, "change": -7.53, "change_pct": -0.95, "return_1y": -3.1, "return_3y": 5.9, "aum": "4,900 Cr", "nav_date": "24-12-2026"},
        {"code": "120716", "name": "UTI Nifty 50 Index Fund - Direct Growth", "category": "Index Fund", "fund_house": "UTI Mutual Fund", "nav": 178.08, "change": -1.73, "change_pct": -0.96, "return_1y": -2.5, "return_3y": 6.8, "aum": "16,200 Cr", "nav_date": "24-12-2026"},
        {"code": "120594", "name": "ICICI Prudential Technology Fund - Direct Growth", "category": "Sectoral Tech", "fund_house": "ICICI Prudential Mutual Fund", "nav": 206.31, "change": -3.79, "change_pct": -1.8, "return_1y": -13.4, "return_3y": 3.4, "aum": "11,200 Cr", "nav_date": "24-12-2026"},
        {"code": "120137", "name": "SBI Magnum Constant Maturity Fund - Direct Growth", "category": "Debt G-Sec", "fund_house": "SBI Mutual Fund", "nav": 69.37, "change": -0.09, "change_pct": -0.13, "return_1y": 2.6, "return_3y": 6.5, "aum": "1,400 Cr", "nav_date": "24-12-2026"},
        {"code": "118987", "name": "HDFC Corporate Bond Fund - Direct Growth", "category": "Debt Corporate", "fund_house": "HDFC Mutual Fund", "nav": 35.33, "change": 0.02, "change_pct": 0.06, "return_1y": 3.4, "return_3y": 6.6, "aum": "28,300 Cr", "nav_date": "24-12-2026"},
        {"code": "118701", "name": "Nippon India Liquid Fund - Direct Growth", "category": "Debt Liquid", "fund_house": "Nippon India Mutual Fund", "nav": 7080.22, "change": 0.24, "change_pct": 0.0, "return_1y": 6.7, "return_3y": 6.9, "aum": "32,400 Cr", "nav_date": "24-12-2026"},
        {"code": "145552", "name": "Motilal Oswal Nasdaq 100 FOF - Direct Growth", "category": "International", "fund_house": "Motilal Oswal Mutual Fund", "nav": 59.76, "change": 0.23, "change_pct": 0.39, "return_1y": 20.9, "return_3y": 27.4, "aum": "4,200 Cr", "nav_date": "24-12-2026"},
        {"code": "130206", "name": "Edelweiss Arbitrage Fund - Direct Growth", "category": "Arbitrage", "fund_house": "Edelweiss Mutual Fund", "nav": 22.86, "change": -0.02, "change_pct": -0.09, "return_1y": 6.7, "return_3y": 7.4, "aum": "11,800 Cr", "nav_date": "24-12-2026"},
        {"code": "118481", "name": "Bandhan Value Fund (Sterling) - Direct Growth", "category": "Value Equity", "fund_house": "Bandhan Mutual Fund", "nav": 174.34, "change": -1.47, "change_pct": -0.84, "return_1y": 0.3, "return_3y": 8.9, "aum": "8,400 Cr", "nav_date": "24-12-2026"},
        {"code": "119250", "name": "DSP Large Cap Fund (Top 100) - Direct Growth", "category": "Large Cap", "fund_house": "DSP Mutual Fund", "nav": 529.33, "change": -5.21, "change_pct": -0.97, "return_1y": -0.9, "return_3y": 10.3, "aum": "3,400 Cr", "nav_date": "24-12-2026"},
        {"code": "120348", "name": "Invesco India Contra Fund - Direct Growth", "category": "Contra Equity", "fund_house": "Invesco Mutual Fund", "nav": 169.18, "change": -1.49, "change_pct": -0.87, "return_1y": 3.9, "return_3y": 13.2, "aum": "14,900 Cr", "nav_date": "24-12-2026"},
        {"code": "118533", "name": "Franklin India Mid Cap Fund (Prima) - Direct Growth", "category": "Mid Cap", "fund_house": "Franklin Templeton Mutual Fund", "nav": 3138.9, "change": -26.95, "change_pct": -0.85, "return_1y": -0.9, "return_3y": 11.3, "aum": "9,800 Cr", "nav_date": "24-12-2026"},
        {"code": "119528", "name": "Aditya Birla Sun Life Large Cap Fund - Direct Growth", "category": "Large Cap", "fund_house": "Aditya Birla Sun Life Mutual Fund", "nav": 599.35, "change": -4.78, "change_pct": -0.79, "return_1y": -1.3, "return_3y": 8.8, "aum": "24,800 Cr", "nav_date": "24-12-2026"},
        {"code": "118955", "name": "HDFC Flexi Cap Fund - Direct Growth", "category": "Flexi Cap", "fund_house": "HDFC Mutual Fund", "nav": 2425.28, "change": -20.87, "change_pct": -0.85, "return_1y": 7.0, "return_3y": 14.9, "aum": "58,400 Cr", "nav_date": "24-12-2026"},
        {"code": "120492", "name": "JM Flexi Cap Fund - Direct Growth", "category": "Flexi Cap", "fund_house": "JM Financial Mutual Fund", "nav": 118.49, "change": -1.22, "change_pct": -1.02, "return_1y": 6.4, "return_3y": 11.5, "aum": "3,800 Cr", "nav_date": "24-12-2026"},
        {"code": "120334", "name": "ICICI Prudential Multi-Asset Fund - Direct Growth", "category": "Multi Asset", "fund_house": "ICICI Prudential Mutual Fund", "nav": 886.65, "change": -3.39, "change_pct": -0.38, "return_1y": -2.0, "return_3y": 11.5, "aum": "41,200 Cr", "nav_date": "24-12-2026"},
        {"code": "149185", "name": "Kotak Multi Cap Fund - Direct Growth", "category": "Multi Cap", "fund_house": "Kotak Mahindra Mutual Fund", "nav": 21.92, "change": -0.19, "change_pct": -0.86, "return_1y": 2.6, "return_3y": 13.1, "aum": "12,400 Cr", "nav_date": "24-12-2026"},
        {"code": "120662", "name": "UTI Flexi Cap Fund - Direct Growth", "category": "Flexi Cap", "fund_house": "UTI Mutual Fund", "nav": 364.41, "change": -3.88, "change_pct": -1.05, "return_1y": 4.9, "return_3y": 7.9, "aum": "25,100 Cr", "nav_date": "24-12-2026"},
        {"code": "118650", "name": "Nippon India Multi Cap Fund - Direct Growth", "category": "Multi Cap", "fund_house": "Nippon India Mutual Fund", "nav": 334.1, "change": -2.5, "change_pct": -0.74, "return_1y": 0.8, "return_3y": 11.0, "aum": "31,800 Cr", "nav_date": "24-12-2026"},
        {"code": "119018", "name": "HDFC Large Cap Fund (Top 100) - Direct Growth", "category": "Large Cap", "fund_house": "HDFC Mutual Fund", "nav": 1272.42, "change": -10.99, "change_pct": -0.86, "return_1y": -0.4, "return_3y": 7.3, "aum": "33,500 Cr", "nav_date": "24-12-2026"},
        {"code": "118632", "name": "Nippon India Large Cap Fund - Direct Growth", "category": "Large Cap", "fund_house": "Nippon India Mutual Fund", "nav": 105.93, "change": -1.07, "change_pct": -1.0, "return_1y": 0.6, "return_3y": 10.4, "aum": "28,900 Cr", "nav_date": "24-12-2026"},
        {"code": "120152", "name": "Kotak Large Cap Fund (Bluechip) - Direct Growth", "category": "Large Cap", "fund_house": "Kotak Mahindra Mutual Fund", "nav": 683.61, "change": -7.38, "change_pct": -1.07, "return_1y": -0.6, "return_3y": 9.4, "aum": "7,800 Cr", "nav_date": "24-12-2026"},
        {"code": "118269", "name": "Canara Robeco Large Cap Fund - Direct Growth", "category": "Large Cap", "fund_house": "Canara Robeco Mutual Fund", "nav": 76.34, "change": -0.78, "change_pct": -1.01, "return_1y": 1.2, "return_3y": 10.2, "aum": "12,300 Cr", "nav_date": "24-12-2026"},
        {"code": "120841", "name": "Quant Mid Cap Fund - Direct Growth", "category": "Mid Cap", "fund_house": "quant Mutual Fund", "nav": 237.95, "change": -1.44, "change_pct": -0.6, "return_1y": 0.1, "return_3y": 5.8, "aum": "10,100 Cr", "nav_date": "24-12-2026"},
        {"code": "127042", "name": "Motilal Oswal Midcap Fund - Direct Growth", "category": "Mid Cap", "fund_house": "Motilal Oswal Mutual Fund", "nav": 120.24, "change": -1.31, "change_pct": -1.08, "return_1y": 4.7, "return_3y": 14.3, "aum": "14,800 Cr", "nav_date": "24-12-2026"},
        {"code": "118668", "name": "Nippon India Growth Mid Cap Fund - Direct Growth", "category": "Mid Cap", "fund_house": "Nippon India Mutual Fund", "nav": 4883.41, "change": -50.28, "change_pct": -1.02, "return_1y": 5.2, "return_3y": 13.0, "aum": "27,400 Cr", "nav_date": "24-12-2026"},
        {"code": "119716", "name": "SBI Midcap Fund - Direct Growth", "category": "Mid Cap", "fund_house": "SBI Mutual Fund", "nav": 263.05, "change": -2.05, "change_pct": -0.77, "return_1y": -0.2, "return_3y": 7.2, "aum": "18,200 Cr", "nav_date": "24-12-2026"},
        {"code": "147445", "name": "Mirae Asset Midcap Fund - Direct Growth", "category": "Mid Cap", "fund_house": "Mirae Asset Mutual Fund", "nav": 43.08, "change": -0.31, "change_pct": -0.71, "return_1y": 4.8, "return_3y": 12.2, "aum": "15,600 Cr", "nav_date": "24-12-2026"},
        {"code": "130503", "name": "HDFC Small Cap Fund - Direct Growth", "category": "Small Cap", "fund_house": "HDFC Mutual Fund", "nav": 155.08, "change": -0.79, "change_pct": -0.51, "return_1y": -2.3, "return_3y": 6.6, "aum": "31,400 Cr", "nav_date": "24-12-2026"},
        {"code": "146130", "name": "Canara Robeco Small Cap Fund - Direct Growth", "category": "Small Cap", "fund_house": "Canara Robeco Mutual Fund", "nav": 44.4, "change": -0.25, "change_pct": -0.56, "return_1y": 3.8, "return_3y": 8.2, "aum": "10,800 Cr", "nav_date": "24-12-2026"},
        {"code": "125497", "name": "SBI Small Cap Fund - Direct Growth", "category": "Small Cap", "fund_house": "SBI Mutual Fund", "nav": 212.2, "change": -0.59, "change_pct": -0.28, "return_1y": 9.8, "return_3y": 10.1, "aum": "28,900 Cr", "nav_date": "24-12-2026"},
        {"code": "119212", "name": "DSP Small Cap Fund - Direct Growth", "category": "Small Cap", "fund_house": "DSP Mutual Fund", "nav": 251.6, "change": 0.38, "change_pct": 0.15, "return_1y": 15.8, "return_3y": 13.6, "aum": "14,200 Cr", "nav_date": "24-12-2026"},
        {"code": "120591", "name": "ICICI Prudential Smallcap Fund - Direct Growth", "category": "Small Cap", "fund_house": "ICICI Prudential Mutual Fund", "nav": 100.53, "change": -0.41, "change_pct": -0.41, "return_1y": 3.8, "return_3y": 7.4, "aum": "8,900 Cr", "nav_date": "24-12-2026"},
        {"code": "149039", "name": "Navi Nifty 50 Index Fund - Direct Growth", "category": "Index Fund", "fund_house": "Navi Mutual Fund", "nav": 16.72, "change": -0.16, "change_pct": -0.95, "return_1y": -2.4, "return_3y": 6.8, "aum": "1,800 Cr", "nav_date": "24-12-2026"},
        {"code": "120684", "name": "ICICI Prudential Nifty Next 50 Index Fund - Direct Growth", "category": "Index Fund", "fund_house": "ICICI Prudential Mutual Fund", "nav": 66.66, "change": -0.59, "change_pct": -0.88, "return_1y": 4.3, "return_3y": 11.6, "aum": "4,500 Cr", "nav_date": "24-12-2026"},
        {"code": "147622", "name": "Motilal Oswal Nifty Midcap 150 Index Fund - Direct Growth", "category": "Index Fund", "fund_house": "Motilal Oswal Mutual Fund", "nav": 40.51, "change": -0.38, "change_pct": -0.93, "return_1y": 0.7, "return_3y": 10.6, "aum": "1,200 Cr", "nav_date": "24-12-2026"},
        {"code": "143341", "name": "UTI Nifty Next 50 Index Fund - Direct Growth", "category": "Index Fund", "fund_house": "UTI Mutual Fund", "nav": 26.64, "change": -0.24, "change_pct": -0.89, "return_1y": 4.5, "return_3y": 11.9, "aum": "3,400 Cr", "nav_date": "24-12-2026"},
        {"code": "119060", "name": "HDFC ELSS Tax Saver Fund - Direct Growth", "category": "ELSS (Tax Saver)", "fund_house": "HDFC Mutual Fund", "nav": 1564.88, "change": -17.72, "change_pct": -1.12, "return_1y": -0.6, "return_3y": 11.0, "aum": "14,800 Cr", "nav_date": "24-12-2026"},
        {"code": "118803", "name": "Nippon India ELSS Tax Saver Fund - Direct Growth", "category": "ELSS (Tax Saver)", "fund_house": "Nippon India Mutual Fund", "nav": 149.81, "change": -1.11, "change_pct": -0.74, "return_1y": 3.9, "return_3y": 10.5, "aum": "15,200 Cr", "nav_date": "24-12-2026"},
        {"code": "119723", "name": "SBI ELSS Tax Saver Fund - Direct Growth", "category": "ELSS (Tax Saver)", "fund_house": "SBI Mutual Fund", "nav": 475.33, "change": -4.21, "change_pct": -0.88, "return_1y": -2.8, "return_3y": 11.0, "aum": "23,900 Cr", "nav_date": "24-12-2026"},
        {"code": "120847", "name": "Quant ELSS Tax Saver Fund - Direct Growth", "category": "ELSS (Tax Saver)", "fund_house": "quant Mutual Fund", "nav": 465.31, "change": -1.52, "change_pct": -0.33, "return_1y": 9.7, "return_3y": 10.4, "aum": "10,400 Cr", "nav_date": "24-12-2026"},
        {"code": "135781", "name": "Mirae Asset ELSS Tax Saver Fund - Direct Growth", "category": "ELSS (Tax Saver)", "fund_house": "Mirae Asset Mutual Fund", "nav": 59.31, "change": -0.37, "change_pct": -0.62, "return_1y": 2.1, "return_3y": 10.9, "aum": "21,800 Cr", "nav_date": "24-12-2026"},
        {"code": "120323", "name": "ICICI Prudential Value Fund (Value Discovery) - Direct Growth", "category": "Value Equity", "fund_house": "ICICI Prudential Mutual Fund", "nav": 527.31, "change": -4.76, "change_pct": -0.89, "return_1y": -4.0, "return_3y": 10.5, "aum": "44,100 Cr", "nav_date": "24-12-2026"},
        {"code": "120154", "name": "Kotak Conservative Hybrid Fund - Direct Growth", "category": "Debt Hybrid", "fund_house": "Kotak Mahindra Mutual Fund", "nav": 70.92, "change": -0.17, "change_pct": -0.24, "return_1y": 2.6, "return_3y": 7.5, "aum": "2,800 Cr", "nav_date": "24-12-2026"},
        {"code": "151853", "name": "Quant Healthcare Fund - Direct Growth", "category": "Sectoral Pharma", "fund_house": "quant Mutual Fund", "nav": 20.19, "change": -0.13, "change_pct": -0.64, "return_1y": 29.7, "return_3y": 19.0, "aum": "2,100 Cr", "nav_date": "24-12-2026"},
    ]


def get_top_funds() -> list[dict]:
    """Read cached top funds (RAM -> Supabase -> Fast Fallback). Non-blocking."""
    now = time.time()
    with _cache_lock:
        if "funds" in _MEMORY_CACHE and (now - _MEMORY_CACHE_TIME.get("funds", 0) < _CACHE_TTL_SECONDS):
            return _MEMORY_CACHE["funds"]

    data = None
    needs_refresh = False
    try:
        supabase = get_supabase()
        res = supabase.from_table("market_cache").eq("key", "funds").select().execute(timeout=1.5)
        if res.data and len(res.data) > 0:
            row = res.data[0]
            data = row.get("data", [])
            updated_at_str = row.get("updated_at")
            if updated_at_str:
                try:
                    updated_at = datetime.fromisoformat(updated_at_str.replace("Z", "+00:00"))
                    if datetime.now(timezone.utc) - updated_at > timedelta(hours=1):
                        needs_refresh = True
                except Exception:
                    needs_refresh = True
            else:
                needs_refresh = True
        else:
            needs_refresh = True
    except Exception as e:
        logger.error(f"Error reading funds from DB cache: {e}")
        needs_refresh = True

    if data and isinstance(data, list) and len(data) >= 50:
        sanitized = _sanitize_obj(data)
    else:
        sanitized = _get_default_top_funds()
        needs_refresh = True

    with _cache_lock:
        _MEMORY_CACHE["funds"] = sanitized
        _MEMORY_CACHE_TIME["funds"] = now

    if needs_refresh:
        _trigger_background_refresh()

    return sanitized


def _get_default_currency_rates() -> dict:
    return {
        "rates": [
            {"symbol": "USDINR=X", "name": "US Dollar", "short": "USD", "price": 92.9454, "change": 0.0, "change_pct": 0.0},
            {"symbol": "EURINR=X", "name": "Euro", "short": "EUR", "price": 99.3739, "change": 0.0, "change_pct": 0.0},
            {"symbol": "GBPINR=X", "name": "British Pound", "short": "GBP", "price": 118.7931, "change": 0.0, "change_pct": 0.0},
            {"symbol": "JPYINR=X", "name": "Japanese Yen", "short": "JPY", "price": 0.5738, "change": 0.0, "change_pct": 0.0},
            {"symbol": "AEDINR=X", "name": "UAE Dirham", "short": "AED", "price": 25.3088, "change": 0.0, "change_pct": 0.0},
            {"symbol": "CADINR=X", "name": "Canadian Dollar", "short": "CAD", "price": 64.7207, "change": 0.0, "change_pct": 0.0},
            {"symbol": "AUDINR=X", "name": "Australian Dollar", "short": "AUD", "price": 60.5987, "change": 0.0, "change_pct": 0.0},
            {"symbol": "SGDINR=X", "name": "Singapore Dollar", "short": "SGD", "price": 71.495, "change": 0.0, "change_pct": 0.0},
        ],
        "source": "fallback",
        "provider": "Artha Reference Snapshot",
        "delay_note": "Cached Reference Snapshot",
        "as_of": "2026-12-26T00:02:31+00:00",
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }


def get_currency_rates() -> dict:
    """Read cached currency rates (RAM -> Supabase -> Fast Fallback). Non-blocking."""
    now = time.time()
    with _cache_lock:
        if "currency" in _MEMORY_CACHE and (now - _MEMORY_CACHE_TIME.get("currency", 0) < _CACHE_TTL_SECONDS):
            return _MEMORY_CACHE["currency"]

    data = None
    needs_refresh = False
    try:
        supabase = get_supabase()
        res = supabase.from_table("market_cache").eq("key", "currency").select().execute(timeout=1.5)
        if res.data and len(res.data) > 0:
            row = res.data[0]
            data = row.get("data", {})
            updated_at_str = row.get("updated_at")
            if updated_at_str:
                try:
                    updated_at = datetime.fromisoformat(updated_at_str.replace("Z", "+00:00"))
                    if datetime.now(timezone.utc) - updated_at > timedelta(hours=1):
                        needs_refresh = True
                except Exception:
                    needs_refresh = True
            else:
                needs_refresh = True
        else:
            needs_refresh = True
    except Exception as e:
        logger.error(f"Error reading currency from DB cache: {e}")
        needs_refresh = True

    if data and isinstance(data, dict) and data.get("rates") and len(data["rates"]) > 0:
        sanitized = _sanitize_obj(data)
    else:
        sanitized = _get_default_currency_rates()
        needs_refresh = True

    with _cache_lock:
        _MEMORY_CACHE["currency"] = sanitized
        _MEMORY_CACHE_TIME["currency"] = now

    if needs_refresh:
        _trigger_background_refresh()

    return sanitized


def _fetch_single_fund_nav(fund: dict, client: httpx.Client, start_date: str | None = None) -> dict:
    """Fetch recent NAV entries for a single mutual fund using narrow startDate window."""
    if start_date is None:
        start_date = (datetime.now(timezone.utc) - timedelta(days=14)).strftime("%Y-%m-%d")
    try:
        url = f"https://api.mfapi.in/mf/{fund['code']}?startDate={start_date}"
        resp = client.get(url, timeout=4)
        if resp.status_code == 200:
            mf_data = resp.json()
            nav_data = mf_data.get("data", [])
            if nav_data and len(nav_data) > 0:
                current_nav = float(nav_data[0]["nav"])
                prev_nav = float(nav_data[1]["nav"]) if len(nav_data) > 1 else current_nav
                change = round(current_nav - prev_nav, 2)
                change_pct = round((change / prev_nav) * 100, 2) if prev_nav > 0 else 0.0

                return {
                    "code": fund["code"],
                    "name": fund["name"],
                    "category": fund["category"],
                    "nav": current_nav,
                    "change": change,
                    "change_pct": change_pct,
                    "return_1y": fund["return_1y"],
                    "return_3y": fund["return_3y"],
                    "aum": fund["aum"],
                }
    except Exception as ex:
        logger.warning(f"Failed NAV fetch for fund {fund['code']}: {ex}")

    return {
        "code": fund["code"],
        "name": fund["name"],
        "category": fund["category"],
        "nav": fund.get("nav", 100.0),
        "change": fund.get("change", 0.0),
        "change_pct": fund.get("change_pct", 0.0),
        "return_1y": fund["return_1y"],
        "return_3y": fund["return_3y"],
        "aum": fund["aum"],
    }


def _is_valid_num(val) -> bool:
    if val is None:
        return False
    try:
        f = float(val)
        return not (math.isnan(f) or math.isinf(f))
    except (ValueError, TypeError):
        return False


_YAHOO_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}


def fetch_live_ticker_rest(symbol: str, decimals: int = 2, client: httpx.Client | None = None) -> dict | None:
    """Fetch exchange-delayed or last close market data directly from Yahoo Finance v8 chart endpoint."""
    url = f"https://query2.finance.yahoo.com/v8/finance/chart/{symbol}?interval=1d&range=5d"
    try:
        if client is not None:
            resp = client.get(url, headers=_YAHOO_HEADERS, timeout=4.0)
        else:
            resp = httpx.get(url, headers=_YAHOO_HEADERS, timeout=4.0)

        if resp.status_code == 200:
            data = resp.json()
            results = data.get("chart", {}).get("result", [])
            if results:
                result = results[0]
                meta = result.get("meta", {})
                price = meta.get("regularMarketPrice")
                quote = result.get("indicators", {}).get("quote", [{}])[0]
                closes = [c for c in quote.get("close", []) if _is_valid_num(c)]

                if not _is_valid_num(price) and closes:
                    price = closes[-1]

                prev_close = meta.get("chartPreviousClose") or meta.get("previousClose")
                if not _is_valid_num(prev_close) and len(closes) >= 2:
                    prev_close = closes[-2]
                elif not _is_valid_num(prev_close) and closes:
                    prev_close = closes[-1]

                if _is_valid_num(price):
                    price_val = round(float(price), decimals)
                    prev_val = round(float(prev_close), decimals) if _is_valid_num(prev_close) else price_val
                    change = round(price_val - prev_val, decimals)
                    change_pct = round((change / prev_val) * 100, 2) if prev_val > 0 else 0.0
                    return {
                        "price": price_val,
                        "change": change,
                        "change_pct": change_pct,
                    }
    except Exception as e:
        logger.debug(f"Direct REST ticker fetch failed for {symbol}: {e}")
    return None


def refresh_market_cache():
    """Background task: concurrently fetch deduplicated market tickers, MF NAVs, and FX rates."""
    now_time = time.time()
    now_iso = datetime.now(timezone.utc).isoformat()
    supabase = get_supabase()

    # 1 & 3 Combined: Collect unique symbols across all regions & currency pairs once
    regions = ["india", "us", "europe", "china", "japan", "arab"]
    region_configs = {r: get_regional_market_config(r) for r in regions}
    currency_pairs = [
        {"symbol": "USDINR=X", "name": "US Dollar", "short": "USD"},
        {"symbol": "EURINR=X", "name": "Euro", "short": "EUR"},
        {"symbol": "GBPINR=X", "name": "British Pound", "short": "GBP"},
        {"symbol": "JPYINR=X", "name": "Japanese Yen", "short": "JPY"},
        {"symbol": "AEDINR=X", "name": "UAE Dirham", "short": "AED"},
        {"symbol": "CADINR=X", "name": "Canadian Dollar", "short": "CAD"},
        {"symbol": "AUDINR=X", "name": "Australian Dollar", "short": "AUD"},
        {"symbol": "SGDINR=X", "name": "Singapore Dollar", "short": "SGD"},
    ]

    fx_symbols = {p["symbol"] for p in currency_pairs}
    unique_symbols: dict[str, int] = {sym: 4 for sym in fx_symbols}
    for cfg in region_configs.values():
        for item in cfg["indices"] + cfg["sectors"] + cfg["stocks"]:
            sym = item.get("symbol")
            if sym and sym not in unique_symbols:
                unique_symbols[sym] = 2

    quotes: dict[str, dict] = {}
    try:
        with httpx.Client(timeout=4.0, limits=httpx.Limits(max_connections=20, max_keepalive_connections=12)) as client:
            def _fetch(pair: tuple[str, int]):
                sym, dec = pair
                res = fetch_live_ticker_rest(sym, decimals=dec, client=client)
                return sym, res

            with ThreadPoolExecutor(max_workers=12) as executor:
                for sym, res in executor.map(_fetch, unique_symbols.items()):
                    if res is not None:
                        quotes[sym] = res
    except Exception as e:
        logger.error(f"Failed pooled quote fetch: {e}")

    def _merge_items(items: list[dict]) -> list[dict]:
        merged = []
        for item in items:
            sym = item.get("symbol", "")
            q = quotes.get(sym)
            if q:
                merged.append({
                    "name": item["name"],
                    "short": item["short"],
                    "symbol": sym,
                    "price": round(q["price"], 2),
                    "change": round(q["change"], 2),
                    "change_pct": q["change_pct"],
                })
            else:
                merged.append({
                    "name": item["name"],
                    "short": item["short"],
                    "symbol": sym,
                    "price": item.get("price", 100.0),
                    "change": item.get("change", 0.0),
                    "change_pct": item.get("change_pct", 0.0),
                })
        return merged

    for reg_name, cfg in region_configs.items():
        try:
            reg_summary = _sanitize_obj({
                "region": reg_name,
                "currency": cfg.get("currency", "₹"),
                "currency_code": cfg.get("currency_code", "INR"),
                "indices": _merge_items(cfg["indices"]),
                "sectors": _merge_items(cfg["sectors"]),
                "stocks": _merge_items(cfg["stocks"]),
                "updated_at": now_iso,
            })

            c_key = f"summary_{reg_name}"
            with _cache_lock:
                _MEMORY_CACHE[c_key] = reg_summary
                _MEMORY_CACHE_TIME[c_key] = now_time
                if reg_name == "india":
                    _MEMORY_CACHE["summary"] = reg_summary
                    _MEMORY_CACHE_TIME["summary"] = now_time

            supabase.from_table("market_cache").upsert({
                "key": c_key,
                "data": reg_summary,
                "updated_at": now_iso,
            }).execute()
        except Exception as ex:
            logger.error(f"Error saving region {reg_name}: {ex}")

    # 2. Top Funds Refresh (narrow 14-day startDate window instead of multi-year history)
    try:
        curated_funds = _get_default_top_funds()
        start_date = (datetime.now(timezone.utc) - timedelta(days=14)).strftime("%Y-%m-%d")
        with httpx.Client(timeout=5.0, limits=httpx.Limits(max_connections=16, max_keepalive_connections=10)) as client:
            with ThreadPoolExecutor(max_workers=10) as executor:
                funds_result = list(executor.map(lambda f: _fetch_single_fund_nav(f, client, start_date), curated_funds))

        if funds_result:
            with _cache_lock:
                _MEMORY_CACHE["funds"] = funds_result
                _MEMORY_CACHE_TIME["funds"] = now_time
            supabase.from_table("market_cache").upsert({
                "key": "funds",
                "data": funds_result,
                "updated_at": now_iso,
            }).execute()
            logger.info("Successfully refreshed top funds cache.")
    except Exception as e:
        logger.error(f"Failed to refresh top funds: {e}")

    # 3. Currency Rates Save
    try:
        valid_results = []
        for pair in currency_pairs:
            q = quotes.get(pair["symbol"])
            if q:
                valid_results.append({
                    "symbol": pair["symbol"],
                    "name": pair["name"],
                    "short": pair["short"],
                    "price": q["price"],
                    "change": q["change"],
                    "change_pct": q["change_pct"],
                })

        if valid_results:
            curr_data = {"rates": valid_results, "updated_at": now_iso}
            with _cache_lock:
                _MEMORY_CACHE["currency"] = curr_data
                _MEMORY_CACHE_TIME["currency"] = now_time
            supabase.from_table("market_cache").upsert({
                "key": "currency",
                "data": curr_data,
                "updated_at": now_iso,
            }).execute()
            logger.info("Successfully refreshed currency rates cache.")
    except Exception as e:
        logger.error(f"Failed to refresh currency: {e}")
