#!/usr/bin/env python3
"""Build the Blackforest Supply prototype into ./site.

Usage: python3 build.py
Templates live in src/templates, content in src/data, assets in src/assets.
"""
import json
import shutil
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, StrictUndefined

ROOT = Path(__file__).parent
SRC = ROOT / "src"
OUT = ROOT / "site"

categories = json.loads((SRC / "data" / "categories.json").read_text())
for i, c in enumerate(categories, 1):
    c["idx"] = i

# Smart Product & Solution Finder rules: which project types, building areas
# and priorities each category answers. Scored in main.js.
finder_rules = {
    "metal-wall-panels": {"type": ["commercial", "industrial", "metal", "datacenter", "institutional", "agricultural", "retrofit"], "area": ["wall"], "need": ["thermal", "look", "speed", "weather"]},
    "metal-roof-panels": {"type": ["commercial", "industrial", "metal", "institutional", "agricultural", "retrofit"], "area": ["roof"], "need": ["speed", "weather", "look"]},
    "snow-retention-roof-attachments": {"type": ["commercial", "industrial", "metal", "institutional", "agricultural", "retrofit"], "area": ["roof"], "need": ["snow", "weather"]},
    "architectural-rainscreen-panels": {"type": ["commercial", "institutional", "datacenter", "retrofit"], "area": ["wall"], "need": ["look", "weather", "thermal"]},
    "louvers-sunshades-screening": {"type": ["commercial", "industrial", "datacenter", "institutional"], "area": ["openings"], "need": ["air", "look", "thermal"]},
    "soffits-trim": {"type": ["commercial", "industrial", "metal", "institutional", "agricultural", "retrofit"], "area": ["edges", "roof"], "need": ["look", "weather"]},
}
for c in categories:
    finder_rules[c["slug"]].update(name=c["name"], image=c["image"], brands=", ".join(b["name"] for b in c["brands"]))

markets = [
    {"name": "Commercial & institutional", "img": "bf-exterior.webp", "alt": "Commercial building with metal and wood-look facade panels",
     "text": "Offices, schools, healthcare and mixed-use buildings where the facade has to look right and perform for decades.",
     "systems": ["Rainscreen panels", "Metal wall panels", "Sunshades"]},
    {"name": "Industrial & warehouse", "img": "bf-envelope.webp", "alt": "Industrial building with louvers and overhead door",
     "text": "Distribution, manufacturing and cold storage, where thermal performance, durability and schedule matter most.",
     "systems": ["Insulated metal panels", "Louvers", "Roof panels"]},
    {"name": "Metal buildings", "img": "bldg-industrial.webp", "alt": "Metal building roof against the sky",
     "text": "Exposed-fastener and standing seam roof and wall packages for metal building builders, with trim and attachments matched.",
     "systems": ["R-panel and PBR", "Standing seam", "Soffits and trim"]},
    {"name": "Data centers", "img": "bf-datacenter.webp", "alt": "Data center hall with server racks",
     "text": "Envelope and interior systems for new builds, plus rapid-response support for Day 2 retrofits and expansions.",
     "systems": ["Insulated panels", "Louvers and screening", "Raised access flooring"]},
    {"name": "Prefabricated & modular", "img": "bf-prefab.webp", "alt": "Modular building unit inside a factory",
     "text": "Specialty systems integration for offsite construction, focused on repeatability, schedule and QA/QC.",
     "systems": ["Panel systems", "Envelope components", "Interior finishes"]},
]

env = Environment(loader=FileSystemLoader(SRC / "templates"), autoescape=False, undefined=StrictUndefined, trim_blocks=True, lstrip_blocks=True)
base_ctx = dict(categories=categories, loader=False, body_class="")


def asset_version():
    """Short hash of the CSS and JS so browsers fetch fresh files after every change."""
    import hashlib
    h = hashlib.sha1()
    for f in ("assets/css/styles.css", "assets/js/main.js"):
        h.update((SRC / f).read_bytes())
    return h.hexdigest()[:10]


def render(template, out_name, **ctx):
    html = env.get_template(template).render(**{**base_ctx, 'asset_v': asset_version(), **ctx})
    (OUT / out_name).write_text(html)
    print(f"  {out_name}")


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    shutil.copytree(SRC / "assets", OUT / "assets")

    render("index.html", "index.html", page="home", canonical="", loader=True,
           title="Metal Wall & Roof Panels Distributor, Columbus OH | ATAS, Central States, CENTRIA, S-5! | Blackforest Supply",
           description="Blackforest Supply is a Columbus, Ohio distributor of commercial building exterior systems: metal wall and roof panels, insulated panels, rainscreen, louvers, soffits and S-5! snow retention. Quotes within one business day.",
           finder_rules=finder_rules, markets=markets)

    for c in categories:
        others = [o for o in categories if o["slug"] != c["slug"]]
        related = others[c["idx"] - 1:] + others[:c["idx"] - 1]
        render("category.html", f"{c['slug']}.html", page="category", canonical=c["slug"],
               title=c["seo_title"], description=c["seo_desc"], c=c, related=related[:3])

    render("about.html", "about.html", page="about", canonical="about",
           title="About Blackforest Supply | Specialty Building Systems Partner, Columbus OH",
           description="Blackforest Supply is a Columbus, Ohio specialty building systems partner: exterior systems from ATAS, Central States, CENTRIA and S-5!, plus operational, data center and prefabricated solutions.")
    render("contact.html", "contact.html", page="contact", canonical="contact",
           title="Request a Quote or Book a Consultation | Blackforest Supply",
           description="Request a quote for metal wall and roof panels, rainscreen, louvers, soffits and snow retention, or book a consultation with a Blackforest Supply specialist.")
    render("thank-you.html", "thank-you.html", page="thanks", canonical="thank-you",
           title="Thank you | Blackforest Supply", description="Your request has been received.")
    render("404.html", "404.html", page="404", canonical="404",
           title="Page not found | Blackforest Supply", description="This page could not be found.")
    render("privacy.html", "privacy.html", page="privacy", canonical="privacy",
           title="Privacy policy | Blackforest Supply", description="How Blackforest Supply collects and uses information.")

    # sitemap for the launch build
    urls = ["", "about", "contact"] + [c["slug"] for c in categories]
    (OUT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>https://www.thebfsupply.com/{u}</loc></url>\n" for u in urls) + "</urlset>\n")
    print("Done.")


if __name__ == "__main__":
    main()
