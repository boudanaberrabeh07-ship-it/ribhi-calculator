#!/usr/bin/env python3
"""Fetch public Google Trends RSS signals for Algeria and publish a JSON snapshot.
These are search-interest signals, not verified sales or order counts.
"""
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

FEED_URL = "https://trends.google.com/trending/rss?geo=DZ"
OUT = Path("product-hunter/data/market-signals.json")
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ProductHunterMarketRadar/1.0)"}

CATEGORY_RULES = {
    "المنزل والتنظيم": ["منظم", "تنظيف", "مطبخ", "مصباح", "إضاءة", "أثاث", "منزل", "maison", "nettoyage", "cuisine", "lampe"],
    "السيارات": ["سيارة", "سيارات", "سيارة", "automobile", "voiture", "auto", "pneu", "سيارات"],
    "إكسسوارات الهاتف": ["هاتف", "هاتف", "شاحن", "سماعات", "iphone", "samsung", "smartphone", "chargeur", "écouteur"],
    "العناية الشخصية": ["عطر", "تجميل", "شعر", "بشرة", "parfum", "beauté", "cheveux", "soin"],
    "الرياضة": ["رياضة", "لياقة", "كرة", "sport", "fitness", "football"],
    "الأطفال": ["أطفال", "طفل", "لعبة", "لعب", "bébé", "jouet", "enfant"],
    "الأجهزة والإلكترونيات": ["تلفاز", "حاسوب", "ordinateur", "télévision", "électronique", "robot"],
    "الأزياء": ["ملابس", "حذاء", "أحذية", "vêtement", "chaussure", "mode"],
}

def category_for(title):
    text = title.casefold()
    for category, words in CATEGORY_RULES.items():
        if any(word.casefold() in text for word in words):
            return category
    return "غير مصنف — راجع الإشارة"

def clean(value):
    return re.sub(r"\\s+", " ", (value or "").strip())

def main():
    request = urllib.request.Request(FEED_URL, headers=HEADERS)
    with urllib.request.urlopen(request, timeout=35) as response:
        raw = response.read()
    root = ET.fromstring(raw)
    items = []
    for item in root.findall(".//item"):
        title = clean(item.findtext("title"))
        if not title:
            continue
        traffic = clean(item.findtext("{https://trends.google.com/trending/rss}approx_traffic"))
        description = clean(item.findtext("description"))
        link = clean(item.findtext("link"))
        published = clean(item.findtext("pubDate"))
        items.append({
            "title": title,
            "category": category_for(title),
            "traffic": traffic,
            "description": description[:500],
            "link": link or "https://trends.google.com/trends/explore?geo=DZ",
            "published": published,
            "signal_type": "Google Trends search interest",
            "evidence_level": "search_interest_not_sales"
        })
    payload = {
        "country": "DZ",
        "source": FEED_URL,
        "source_label": "Google Trends — Algeria",
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "items": items[:50],
        "disclaimer": "Search interest signals only. Not verified product sales, orders, or revenue."
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Published {len(items)} Algeria trend signals.")

if __name__ == "__main__":
    main()
