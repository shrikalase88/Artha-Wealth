"""Smoke & contract tests for Artha Wealth FastAPI market endpoints."""

from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

from app.main import app
from app.services import market_service


client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_invalid_content_length_returns_400():
    resp = client.get("/api/v1/market/indices", headers={"Content-Length": "not-a-number"})
    assert resp.status_code == 400


def test_market_endpoints_fallback_and_sanitize():
    mock_supa = MagicMock()
    mock_supa.from_table.return_value.eq.return_value.select.return_value.execute.return_value.data = []
    market_service._MEMORY_CACHE.clear()
    market_service._MEMORY_CACHE_TIME.clear()

    with patch("app.services.market_service.get_supabase", return_value=mock_supa), \
         patch("app.services.market_service._trigger_background_refresh", return_value=None):
        summary_resp = client.get("/api/v1/market/summary?region=india")
        assert summary_resp.status_code == 200
        body = summary_resp.json()
        assert body["region"] == "india"
        assert len(body["indices"]) >= 3
        assert len(body["sectors"]) >= 6

        funds_resp = client.get("/api/v1/market/top-funds")
        assert funds_resp.status_code == 200
        assert len(funds_resp.json()) >= 50

        fx_resp = client.get("/api/v1/market/currency")
        assert fx_resp.status_code == 200
        assert len(fx_resp.json()["rates"]) >= 8

    sanitized = market_service._sanitize_obj({"a": float("nan"), "b": [float("inf"), 12.5]})
    assert sanitized == {"a": 0.0, "b": [0.0, 12.5]}


def test_refresh_market_cache_deduplicates_symbols_and_uses_narrow_mfapi_window():
    seen_tickers = []
    seen_mf_urls = []
    mock_supa = MagicMock()

    def fake_fetch_ticker(symbol: str, decimals: int = 2, client=None):
        seen_tickers.append((symbol, decimals))
        return {"price": round(100.1234, decimals), "change": round(1.2345, decimals), "change_pct": 1.25}

    class FakeResp:
        status_code = 200

        def json(self):
            return {"data": [{"nav": "102.50"}, {"nav": "100.00"}]}

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def get(self, url, timeout=5):
            seen_mf_urls.append(url)
            return FakeResp()

    with patch("app.services.market_service.get_supabase", return_value=mock_supa), \
         patch("app.services.market_service.fetch_live_ticker_rest", side_effect=fake_fetch_ticker), \
         patch("app.services.market_service.httpx.Client", FakeClient):
        market_service.refresh_market_cache()

    # ^NSEBANK, SHEL.L, 2222.SR, 7203.T etc. overlap between indices/sectors/stocks -> deduplicated
    assert len(seen_tickers) == len({s for s, _ in seen_tickers})
    # FX symbols get 4 decimal places
    assert ("JPYINR=X", 4) in seen_tickers
    # All master MFAPI fetches use startDate window instead of multi-year history
    assert len(seen_mf_urls) == len(market_service._get_default_top_funds())
    assert all("?startDate=" in u for u in seen_mf_urls)
