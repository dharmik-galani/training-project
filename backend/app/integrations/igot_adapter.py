"""
Adapters for institutional platforms (iGOT Karmayogi SSO & Catalog, NSSTA TPAC).
Currently implements deterministic mock adapters with identical interfaces to future live APIs.
"""
from typing import Any, Dict, List
from app.core.config import get_settings


class IGOTKarmayogiAdapter:
    def __init__(self) -> None:
        self.settings = get_settings()

    def get_sso_status(self) -> Dict[str, Any]:
        return {
            "provider": "iGOT Karmayogi SSO Adapter",
            "mode": self.settings.IGOT_SSO_MODE,
            "is_live": self.settings.IGOT_SSO_MODE == "oidc",
            "notice": (
                "Running in Sandbox Mock SSO mode for SIH 2026 demonstration. "
                "Do not treat demo SSO tokens as official government authentication."
            ),
            "portal_url": self.settings.IGOT_API_BASE_URL,
        }

    def fetch_external_catalog_metadata(self) -> List[Dict[str, Any]]:
        return [
            {
                "source": "iGOT Karmayogi (Mock Catalog Entry)",
                "portal": "https://igotkarmayogi.gov.in",
                "status": "mock_synced",
            },
            {
                "source": "NSSTA / TPAC (Mock Catalog Entry)",
                "portal": "https://nssta.gov.in",
                "status": "mock_synced",
            },
        ]


igot_adapter = IGOTKarmayogiAdapter()

