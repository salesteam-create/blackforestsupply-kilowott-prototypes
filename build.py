#!/usr/bin/env python3
"""Build the Blackforest Supply prototype into ./site.

Usage: python3 build.py
Templates live in src/templates, content in src/data/site.json, assets in src/assets.
"""
import hashlib
import json
import shutil
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, StrictUndefined

ROOT = Path(__file__).parent
SRC = ROOT / "src"
OUT = ROOT / "site"

data = json.loads((SRC / "data" / "site.json").read_text())
groups, services = data["groups"], data["services"]
items = groups + services
for i, g in enumerate(groups, 1):
    g["num"] = f"{i:02d}"
for i, s in enumerate(services, 1):
    s["num"] = f"S{i}"

# Project planner: which project types, stages and needs each group/service answers (scored in main.js)
planner = {
    "exterior-architectural-systems": {"type": ["datacenter", "commercial", "industrial", "healthcare"], "stage": ["precon", "procure", "build"], "need": ["exterior"]},
    "envelope-performance-components": {"type": ["datacenter", "commercial", "industrial", "healthcare"], "stage": ["precon", "procure", "build", "day2"], "need": ["exterior", "envelope"]},
    "high-end-interior-finishes": {"type": ["commercial", "healthcare", "datacenter"], "stage": ["precon", "procure", "build"], "need": ["interior"]},
    "adaptive-technology-interiors": {"type": ["datacenter", "commercial", "healthcare"], "stage": ["precon", "procure", "build", "day2"], "need": ["technology"]},
    "data-center-evolution": {"type": ["datacenter"], "stage": ["day2", "build"], "need": ["technology", "envelope", "exterior"]},
    "operational-construction-support": {"type": ["datacenter", "commercial", "industrial", "healthcare"], "stage": ["build"], "need": ["equipment"]},
    "prefabricated-modular-solutions": {"type": ["datacenter", "healthcare", "commercial"], "stage": ["precon", "procure"], "need": ["prefab"]},
}
for it in items:
    planner[it["slug"]].update(name=it["name"], image=it["image"], kind=it["kind"])

env = Environment(loader=FileSystemLoader(SRC / "templates"), autoescape=False, undefined=StrictUndefined, trim_blocks=True, lstrip_blocks=True)


def asset_version():
    """Short hash of the CSS and JS so browsers fetch fresh files after every change."""
    h = hashlib.sha1()
    for f in ("assets/css/styles.css", "assets/js/main.js"):
        h.update((SRC / f).read_bytes())
    return h.hexdigest()[:10]


def render(template, out_name, **ctx):
    base = dict(groups=groups, services=services, items=items, asset_v=asset_version(), page="", canonical="")
    html = env.get_template(template).render(**{**base, **ctx})
    (OUT / out_name).write_text(html)
    print(f"  {out_name}")


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    shutil.copytree(SRC / "assets", OUT / "assets")

    render("index.html", "index.html", page="home",
           title="Specialty Building Materials Supplier for Data Centers & Mission-Critical Projects | Columbus, OH | Blackforest Supply",
           description="Blackforest Supply sources hard-to-get building systems for data centers and mission-critical construction: exterior and envelope systems, interior finishes, technology interiors, retrofit, jobsite equipment and prefab. Columbus, Ohio.",
           planner=planner)

    for it in items:
        same = groups if it["kind"] == "group" else services
        others = [o for o in same if o["slug"] != it["slug"]]
        render("detail.html", f"{it['slug']}.html", page=it["kind"], canonical=it["slug"],
               title=it["seo_title"], description=it["seo_desc"], it=it, related=others)

    render("about.html", "about.html", page="about", canonical="about",
           title="About Blackforest Supply | Strategic Supply Partner for Mission-Critical Construction",
           description="Blackforest Supply is a Columbus, Ohio specialty construction supplier and strategic partner for data centers and mission-critical projects, from pre-construction through closeout.")
    render("contact.html", "contact.html", page="contact", canonical="contact",
           title="Request a Quote or a Lead-Time Check | Blackforest Supply",
           description="Request a quote, send a schedule for a lead-time check, or talk to a Blackforest Supply specialist. Reply within one business day.")
    render("thank-you.html", "thank-you.html", page="thanks", canonical="thank-you",
           title="Thank you | Blackforest Supply", description="Your request has been received.")
    render("404.html", "404.html", page="404", canonical="404",
           title="Page not found | Blackforest Supply", description="This page could not be found.")
    render("privacy.html", "privacy.html", page="privacy", canonical="privacy",
           title="Privacy policy | Blackforest Supply", description="How Blackforest Supply collects and uses information.")

    urls = ["", "about", "contact"] + [it["slug"] for it in items]
    (OUT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>https://www.thebfsupply.com/{u}</loc></url>\n" for u in urls) + "</urlset>\n")
    print("Done.")


if __name__ == "__main__":
    main()
