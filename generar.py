"""Genera las páginas estáticas a partir de contenido.json. Python 3, sin dependencias."""
from html import escape
import json
from pathlib import Path
from urllib.parse import urlencode

ROOT=Path(__file__).resolve().parent
DIST=ROOT/'dist'
DATA=json.loads((ROOT/'contenido.json').read_text(encoding='utf-8'))
FAMILIES=DATA['families']
BY_SLUG={c['slug']:c for c in FAMILIES}
H='https://semillasiluro.com'
ACCESS='acceso.html'
PRIVACY=H+'/politica-privacidad/'
MAP='https://www.google.com/maps?cid=8129548501629249043'
CREDIT='https://zerion.es/green-digital/'
PHONE='tel:+34937918025'


def h(text): return escape(str(text),quote=True)


def number(count): return f'{count:,}'.replace(',','.')


def url_page(path, **params): return path+('?' + urlencode(params) if params else '')


def button(label,url,variant='primary', extra=''):
    return f'<a class="button {variant}" href="{h(url)}" {extra}>{h(label)}</a>'


def img(path,alt='',cls='',priority=False):
    load='fetchpriority="high" decoding="sync"' if priority else 'loading="lazy" decoding="async"'
    return f'<img src="{h(path)}" alt="{h(alt)}" class="{h(cls)}" {load}>'


def nav_link(label,path,active):
    current=' aria-current="page"' if active else ''
    return f'<a href="{h(path)}"{current}>{h(label)}</a>'


def floating_controls(prefix):
    p=prefix
    return f'''<a href="#arriba" class="back-to-top" aria-label="Volver arriba" hidden><span class="top-icon" aria-hidden="true">↑</span><span class="top-label" aria-hidden="true">Volver arriba</span></a>
<aside class="assistant" aria-label="Asistencia Semillas Iluro">
  <button class="assistant-toggle" type="button" aria-label="Abrir asistencia Semillas Iluro" aria-controls="assistant-panel" aria-expanded="false" hidden>
    <img src="{p}assets/favicon.png" alt="" width="40" height="40"><span class="assistant-label" aria-hidden="true">Abrir asistencia</span>
  </button>
  <section class="assistant-panel" id="assistant-panel" role="dialog" aria-labelledby="assistant-title" hidden>
    <header class="assistant-heading"><div><h2 id="assistant-title">Asistencia Semillas Iluro</h2><p>Guía de consulta</p></div><button id="assistant-close" class="assistant-close" type="button" aria-label="Cerrar asistencia">×</button></header>
    <div class="assistant-body">
      <div id="assistant-topics"><p>¿En qué podemos orientarte?</p><ul class="assistant-options">
      <li><button type="button" data-topic="producto">Buscar un producto</button></li>
      <li><button type="button" data-topic="gamas">Explorar gamas y catálogos</button></li>
      <li><button type="button" data-topic="profesional">Acceder como profesional</button></li>
      <li><button type="button" data-topic="contacto">Contactar con el equipo</button></li>
      </ul></div>
      <div id="assistant-answer" hidden><p id="assistant-message" tabindex="-1"></p><ul class="assistant-options" id="assistant-links"></ul><button class="plain assistant-back" type="button" id="assistant-back">Elegir otro tema</button></div>
    </div>
  </section>
</aside>'''


SEARCH_ICON='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4 4"/></svg>'


def site_search():
    return f'''<dialog class="site-search" id="buscador-web" aria-labelledby="buscador-titulo">
<div class="site-search-inner"><header class="site-search-head"><h2 id="buscador-titulo">Buscar en Semillas Iluro</h2><button class="site-search-close" type="button" aria-label="Cerrar buscador">×</button></header>
<form class="site-search-form" role="search"><label class="search-sr-only" for="busqueda-web">Buscar productos, categorías, catálogos e información</label><div class="site-search-field">{SEARCH_ICON}<input id="busqueda-web" type="search" placeholder="Producto, referencia o tema…" maxlength="120" autocomplete="off" autofocus><button class="site-search-clear" type="button" aria-label="Limpiar búsqueda" hidden>×</button></div></form></div>
<div class="site-search-filters" role="group" aria-label="Filtrar resultados por área" hidden></div>
<div class="site-search-results" id="busqueda-resultados"><p class="site-search-status" role="status" id="busqueda-status" aria-atomic="true"></p><div id="busqueda-inicio"></div><div id="busqueda-grupos" hidden></div></div>
<footer class="site-search-footer"><span><kbd>↑</kbd> <kbd>↓</kbd> Recorrer <kbd>↵</kbd> Abrir</span><span><kbd>Esc</kbd> Cerrar</span></footer>
</dialog>'''

def shell(title,description,content,current='',prefix='',scripts=(),styles=()):
    p=prefix
    nav=[('Catálogo','catalogo.html','catalogo'),('Catálogos PDF','catalogos.html','catalogos'),('Empresa','empresa.html','empresa'),('Contacto','contacto.html','contacto')]
    menu=''.join(nav_link(label,p+path,current==key) for label,path,key in nav)
    extra_styles='\n'.join(f'<link rel="stylesheet" href="{p}assets/{style}">' for style in styles)
    files='\n'.join(f'<script defer src="{p}assets/{script}"></script>' for script in ('sitio.js','asistencia.js','busqueda-contenido.js','busqueda.js',*scripts))
    return f'''<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#ffffff">
<title>{h(title)}</title><meta name="description" content="{h(description)}">
<link rel="icon" href="{p}assets/favicon.png"><link rel="stylesheet" href="{p}assets/iluro.css">
{extra_styles}
{files}</head><body data-root="{h(p)}" id="arriba">
<a class="skip" href="#contenido">Saltar al contenido</a>
<header class="site-header"><div class="wrap header-inner"><a href="{p}index.html" class="brand" aria-label="Semillas Iluro, inicio"><img src="{p}assets/logo.png" alt="Semillas Iluro" width="155" height="57"></a>
<div class="header-tools"><button class="site-search-toggle" type="button" aria-label="Abrir buscador" title="Buscar" aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" aria-controls="buscador-web" hidden>{SEARCH_ICON}</button>
<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="menu-principal" hidden>Menú</button></div>
<nav id="menu-principal" class="header-nav" aria-label="Principal">
<div class="header-links">{menu}</div>
<div class="header-actions"><a class="header-phone" href="{PHONE}">93 791 80 25</a>{button('Acceso profesional',p+ACCESS,'account')}</div></nav>
</div></header>
<main id="contenido">{content}</main>
<footer class="site-footer"><div class="wrap"><div class="foot-grid"><div class="foot-brand"><a href="{p}index.html"><img src="{p}assets/logo.png" width="165" height="61" alt="Semillas Iluro, inicio"></a><p>Semillas y plantas al por mayor.</p></div>
<div><strong>Catálogo</strong><a href="{p}catalogo.html#familias">Gamas de producto</a><a href="{p}catalogos.html">Catálogos PDF</a><a href="{p+ACCESS}">Acceso profesional</a></div>
<div><strong>Semillas Iluro</strong><a href="{p}empresa.html">La empresa</a><a href="{p}noticias.html">Noticias</a><a href="{p}contacto.html">Contacto</a></div>
<div><strong>Dosrius, Barcelona</strong><a href="{PHONE}">93 791 80 25</a><a href="mailto:info@semillasiluro.com">info@semillasiluro.com</a><a href="https://www.instagram.com/semillasiluro/">Instagram</a></div></div>
<div class="foot-bottom"><span>Semillas Iluro, S.L.U.</span><a class="foot-credit" href="{CREDIT}">Desarrollado por <strong>Green Digital</strong></a><div class="foot-legal"><a href="{p}legal.html">Información legal</a><a href="{PRIVACY}">Privacidad</a></div></div></div></footer>
{floating_controls(p)}
{site_search()}
</body></html>'''


def bread(*crumbs, prefix=''):
    parts=[f'<li><a href="{prefix}index.html">Inicio</a></li>']
    for label,link in crumbs:
        parts.append(f'<li>{f"<a href={chr(34)}{h(link)}{chr(34)}>{h(label)}</a>" if link else f"<span aria-current={chr(34)}page{chr(34)}>{h(label)}</span>"}</li>')
    return '<nav class="breadcrumbs" aria-label="Ruta"><ol>'+''.join(parts)+'</ol></nav>'


def cta(prefix='',family=None):
    dest=prefix+url_page('contacto.html',gama=family) if family else prefix+'contacto.html'
    return f'''<section class="contact-band"><div class="wrap band-inner"><div><h2>¿Qué necesita tu negocio?</h2><p>Cuéntanos qué referencias o formatos estás buscando.</p></div><div class="actions">{button('Preparar consulta',dest)}<a class="text-link" href="{PHONE}">Llamar al 93 791 80 25</a></div></div></section>'''


def family_index():
    all_families=f'<li><a href="{H}/tienda/" data-family="">Todas las familias</a></li>'
    families=''.join(f'''<li><a href="familias/{c['slug']}/index.html" data-family="{c['id']}"><span>{h(c['name'])}</span><small>{number(c['count'])}</small></a></li>''' for c in FAMILIES)
    return all_families+families


def feature_families():
    chapters=FAMILIES[:6]
    index=''.join(f'''<li><a href="#gama-{c['slug']}" data-jump="{c['slug']}">{h(c['name'])}</a></li>''' for c in chapters)
    photos=''.join(f'''<figure data-slide="{c['slug']}"{' class="active"' if i==0 else ''}>{img(c['photo'],c['alt'])}</figure>''' for i,c in enumerate(chapters))
    articles=''.join(f'''<article class="chapter" id="gama-{c['slug']}" data-chapter="{c['slug']}" data-title="{h(c['name'])}">
<div class="chapter-photo">{img(c['photo'],c['alt'])}</div><div class="chapter-copy">{img(c['icon'],'','chapter-icon')}
<h3>{h(c['label'])}</h3><p>{h(c['desc'])}</p>{button('Explorar '+c['name'].lower(),f"familias/{c['slug']}/index.html",'chapter-action')}</div></article>''' for c in chapters)
    return f'''<section class="range" id="gamas"><div class="wrap">
<div class="section-top" data-entry><h2>Gamas de producto</h2>{button('Ver todas las familias','catalogo.html#familias','collection')}</div>
<nav aria-label="Recorrido por gamas" class="chapter-index"><span class="chapter-highlight" aria-hidden="true"></span><ul>{index}</ul></nav>
<div class="sequence" data-sequence><div class="visual" aria-hidden="true"><div class="visual-stack">{photos}</div><p data-caption>{h(chapters[0]['name'])}</p></div><div class="chapters">{articles}</div></div>
</div></section>'''


def campaign_card(document, grid=False):
    heading='h2' if grid else 'h3'
    title, _, series=document['name'].partition(' · ')
    subtitle=f'<span class="campaign-series">{h(series)}</span>' if series else ''
    return f'''<a class="campaign-card" href="{h(document['url'])}" aria-label="{h('Abrir PDF · '+document['name'])}">
<div class="campaign-cover">{img(document['cover'])}</div><div class="campaign-info"><{heading}>{h(title)}</{heading}>{subtitle}<p>PDF · {document['pages']} páginas</p><span class="campaign-open">Abrir PDF</span></div></a>'''

def catalog_documents():
    cards=''.join(f'<li>{campaign_card(document, grid=True)}</li>' for document in DATA['pdf'])
    return f'<ul class="publications" aria-label="Catálogos disponibles en PDF">{cards}</ul>'


def campaign_carousel():
    cards=''.join(f'<li class="campaign-slide">{campaign_card(document)}</li>' for document in DATA['pdf'])
    return f'''<div class="campaign-carousel" data-carousel>
<ul class="campaign-track" id="campanas-pdf" tabindex="0" aria-label="Catálogos de campaña">{cards}</ul>
<div class="campaign-controls" data-carousel-controls hidden>
<button type="button" class="campaign-arrow" data-carousel-prev aria-controls="campanas-pdf" aria-label="Catálogo anterior"><span aria-hidden="true"></span></button>
<button type="button" class="campaign-arrow" data-carousel-next aria-controls="campanas-pdf" aria-label="Catálogo siguiente"><span aria-hidden="true"></span></button></div>
</div>'''


def product_showcases():
    published=(DIST/'assets'/'catalogo-datos.js').read_text(encoding='utf-8')
    items={item['id']:item for item in json.loads(published.removeprefix('window.catalogoIluro = ').strip().removesuffix(';'))['items']}
    blocks=[]
    for selection in DATA['escaparates']:
        identifier=selection['id']
        family=selection['familia']
        family_name=next(c['name'] for c in FAMILIES if c['id']==family)
        cards=[]
        for product_id in selection['productos']:
            item=items[product_id]
            photo=item['images'][0][0]
            meta=f'Ref. {item["sku"]}' if item['sku'] else family_name
            target=url_page('catalogo.html',familia=family,producto=product_id)+'#productos'
            cards.append(f'''<li><a class="product" href="{h(target)}"><span class="product-photo">{img(photo)}</span>
<span class="product-info"><strong>{h(item['name'])}</strong><small>{h(meta)}</small><span class="product-action">Ver ficha</span></span></a></li>''')
        family_url=url_page('catalogo.html',familia=family)+'#productos'
        blocks.append(f'''<section class="home-showcase" id="{h(identifier)}" aria-labelledby="{h(identifier)}-titulo">
<div class="section-top" data-entry><h2 id="{h(identifier)}-titulo">{h(selection['titulo'])}</h2>{button(selection['enlace'],family_url,'collection')}</div>
<ul class="home-product-grid">{''.join(cards)}</ul></section>''')
    return '<div class="wrap home-showcases">'+''.join(blocks)+'</div>'


def home():
    return f'''<section class="hero">
<figure class="hero-photo" aria-hidden="true"><picture><source media="(max-width: 620px)" srcset="{h(DATA['hero_mobile'])}">{img(DATA['hero'],'','',True)}</picture></figure>
<div class="wrap hero-grid">
<div class="hero-copy"><h1>Semillas y plantas<br class="desktop-break"> al por mayor</h1>
<p>Plantíos, semillas y planta ornamental para centros de jardinería, viveros, floristerías y comercios especializados.</p>
<div class="actions">{button('Explorar catálogo','catalogo.html')}{button('Consulta comercial','contacto.html','outline')}</div></div>
</div></section>
{feature_families()}
{product_showcases()}
<section class="editions"><div class="wrap"><div class="section-top" data-entry><h2>Catálogos de campaña</h2>{button('Ver todos los PDF','catalogos.html','collection')}</div>{campaign_carousel()}</div></section>
<section class="about-block wrap" data-entry><figure>{img(DATA['company'],'Instalaciones y cultivos de Semillas Iluro en Dosrius')}</figure>
<div><p class="place">Dosrius, Barcelona</p><h2>Semillas Iluro</h2><p>Desde el Maresme seleccionamos y distribuimos semillas y plantas para profesionales en España. Trabajamos contigo para encontrar las referencias y formatos que encajan en tu punto de venta.</p><div class="actions">{button('Conocer la empresa','empresa.html','collection')}{button('Ver noticias','noticias.html','quiet')}</div></div></section>
{cta()}'''


def catalogue():
    family_options=''.join(f'<option value="{c["id"]}">{h(c["name"])}</option>' for c in FAMILIES)
    return f'''<section class="catalogue-intro"><div class="wrap">{bread(('Catálogo',None))}
<div class="catalogue-heading"><h1>Catálogo profesional</h1><p>Encuentra una variedad, busca por referencia o explora las familias.</p></div></div></section>
<div class="wrap catalogue-shell"><div class="catalogue-layout">
<aside id="familias" aria-label="Familias de producto"><details class="family-panel" open>
<summary>Familias <span class="catalogue-chevron" aria-hidden="true"></span></summary>
<ul class="family-index">{family_index()}</ul></details></aside>
<section id="productos" data-catalogue aria-labelledby="productos-titulo">
<form id="catalogue-filters" class="catalogue-filters" role="search" hidden>
<div class="catalogue-search"><label for="busqueda">Buscar productos</label><div class="search-field"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4 4"/></svg><input id="busqueda" type="search" name="q" placeholder="Ej. tomate, rosal o H415" autocomplete="off"></div></div>
<div class="catalogue-filter" data-select><label id="familia-etiqueta" for="familia-filtro">Familia</label><select id="familia-filtro"><option value="">Todas las familias</option>{family_options}</select></div>
<div class="catalogue-filter" data-select><label id="subfamilia-etiqueta" for="subfamilia-filtro">Subcategoría</label><select id="subfamilia-filtro"><option value="">Todas las subcategorías</option></select></div>
</form>
<div class="results-head"><div><h2 id="productos-titulo" tabindex="-1">Todos los productos</h2><p class="catalogue-status"><output id="total-productos" aria-live="polite"></output><span id="catalogue-range"></span></p><a id="catalogue-family-link" hidden>Ver la familia</a></div>
<button type="button" class="catalogue-reset" id="borrar-filtros" hidden>Quitar filtros</button></div>
<div class="products" id="resultado-productos"></div>
<noscript><p>Consulta las familias del catálogo o abre <a href="{H}/tienda/">la tienda profesional</a>.</p></noscript>
<nav class="pager" aria-label="Paginación del catálogo" hidden><button class="page-control" type="button" id="pagina-anterior" aria-label="Página anterior"><span class="catalogue-chevron" aria-hidden="true"></span></button><div class="page-numbers" id="pagina-catalogo"></div><button class="page-control" type="button" id="pagina-siguiente" aria-label="Página siguiente"><span class="catalogue-chevron" aria-hidden="true"></span></button></nav>
<dialog id="detalle" aria-labelledby="detalle-titulo"><form method="dialog" class="close-wrap"><button class="detail-close" type="submit" aria-label="Cerrar ficha" autofocus>×</button></form><div id="datos-producto"></div></dialog>
</section></div></div>'''

def pillar(c):
    p='../../'; hero_img=img(p+c['photo'],c['alt'],'',True)
    branches=''.join(f'''<li><a class="subcat" href="{p+url_page('catalogo.html',familia=c['id'],subcategoria=b['id'])}#productos"><strong>{h(b['title'])}</strong><span>{number(b['count'])} referencias</span></a></li>''' for b in c['branches'])
    items=''.join(f'''<li><a href="{p+url_page('catalogo.html',familia=c['id'],producto=r['id'])}#productos">{img(p+r['image'])}<span>{h(r['name'])}</span>{f'<small>Ref. {h(r["sku"])}</small>' if r['sku'] else ''}</a></li>''' for r in c['featured'])
    nearby=''.join(f'''<li><a href="../{other['slug']}/index.html">{img(p+other['icon'])}<strong>{h(other['name'])}</strong></a></li>''' for other in [q for q in FAMILIES if q['id']!=c['id']][:4])
    prefix= p+url_page('catalogo.html',familia=c['id'])+'#productos'
    consult=p+url_page('contacto.html',gama=c['slug'])
    section=f'<section class="pillar-section wrap"><h2>Subcategorías</h2><ul class="subcategory-list">{branches}</ul></section>' if branches else ''
    showcase=f'<section class="pillar-section wrap"><div class="section-top"><h2>En esta gama</h2>{button("Ver todas las referencias",prefix,"outline")}</div><ul class="featured">{items}</ul></section>' if items else ''
    return f'''<div class="wrap">{bread(('Catálogo',p+'catalogo.html'),(c['name'],None),prefix=p)}
<section class="pillar"><div>{img(p+c['icon'],'','pillar-icon')}<h1>{h(c['label'])}</h1><p>{h(c['desc'])}</p><div class="actions">{button('Ver referencias',prefix)}{button('Consultar esta gama',consult,'outline')}</div></div><figure class="{'isolated' if c['isolated'] else ''}">{hero_img}</figure></section></div>
{section}{showcase}<section class="pillar-section wrap"><div class="section-top"><h2>Otras gamas</h2>{button('Todas las familias',p+'catalogo.html#familias','outline')}</div><ul class="related">{nearby}</ul></section>{cta(p,c['slug'])}'''


def company():
    return f'''<div class="wrap">{bread(('Empresa',None))}<section class="pillar company"><div><p class="place">Dosrius, Barcelona</p><h1>Semillas Iluro</h1><p>Somos una empresa familiar dedicada a seleccionar y distribuir semillas, plantíos y planta ornamental para profesionales de toda España.</p><div class="actions">{button('Consulta comercial','contacto.html')}{button('Ver nuestra gama','catalogo.html','outline')}</div></div><figure>{img(DATA['company'],'Vista de las instalaciones de Semillas Iluro en Dosrius','',True)}</figure></section></div>
<section class="wrap about-block"><figure>{img(DATA['work'],'Terrenos de la ampliación de las instalaciones')}</figure><div><h2>Desde Dosrius</h2><p>Atendemos a centros de jardinería, viveros, floristerías, comercios de bricolaje y profesionales hortofrutícolas. En 2024 anunciamos la ampliación de nuestras instalaciones, con un invernadero y un camión de reparto propio.</p><p>El surtido incluye plantíos Orto Mio y colecciones de cactus, bulbos y planta ornamental.</p><a class="text-link" href="noticias.html">Noticias de la empresa</a></div></section>
<section class="wrap faq" aria-labelledby="faq-titulo"><h2 id="faq-titulo">Preguntas frecuentes</h2>
<div class="faq-list"><details><summary>¿A quién va dirigida la venta?<span class="faq-indicator" aria-hidden="true"></span></summary><p>La venta está dirigida a profesionales registrados. Explora las referencias públicas y usa el acceso profesional para la parte comercial de la tienda.</p></details>
<details><summary>¿Dónde se consultan los formatos de plantío?<span class="faq-indicator" aria-hidden="true"></span></summary><p>En la página de <a href="familias/plantios/index.html">Plantíos</a> y los <a href="catalogos.html">catálogos de Orto Mio</a> aparecen packs, macetas y formatos injertados.</p></details>
<details><summary>¿Puedo consultar una referencia concreta?<span class="faq-indicator" aria-hidden="true"></span></summary><p>Sí. Desde la ficha del catálogo se abre una consulta con la referencia seleccionada. También puedes contactar por teléfono o correo.</p></details></div></section>{cta()}'''


def contact():
    opts=''.join(f'<option value="{h(c["slug"])}">{h(c["name"])}</option>' for c in FAMILIES)
    icons={
        'product':'<path d="M12 21v-8m0 1C6 14 3 10 3 5c6 0 9 3 9 9Zm0 2c0-6 3-9 9-9 0 5-3 9-9 9Z"/>',
        'order':'<path d="M4 8.5 12 4l8 4.5v8L12 21l-8-4.5v-8Zm0 0 8 4.5 8-4.5M12 13v8M8 6.25l8 4.5"/>',
        'professional':'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 12c6 3 12 3 18 0m-9 1v3"/>',
        'other':'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.5-4A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8 11.5h.02m3.98 0h.02m3.98 0h.02"/>',
        'arrow':'<path d="M4 12h15m-6-6 6 6-6 6"/>',
        'route':'<path d="m20 4-6 16-2.7-7.3L4 10l16-6Z"/>',
    }

    def icon(name):
        return f'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{icons[name]}</svg>'

    topics=[
        ('product','Productos y disponibilidad','Gamas, formatos o referencias'),
        ('order','Pedidos y distribución','Entregas o pedidos en curso'),
        ('professional','Acceso profesional','Alta y acceso a la cuenta'),
        ('other','Otra consulta','Propuestas o información general'),
    ]
    choices=''.join(f'''<label class="contact-choice"><input type="radio" name="motivo" value="{key}" aria-describedby="error-motivo" required><span class="contact-choice-card">
{icon(key)}<span><strong>{label}</strong><small>{note}</small></span><i aria-hidden="true"></i></span></label>''' for key,label,note in topics)
    steps=''.join(f'<li><span aria-hidden="true">{i+1}</span> {label}</li>' for i,label in enumerate(('Motivo','Detalles','Tus datos','Revisar')))
    directions='https://www.google.com/maps/dir/?'+urlencode({'api':1,'destination':'41.5916105,2.3989098'})
    return f'''<div class="wrap contact-shell">{bread(('Contacto',None))}
<div class="page-heading contact-heading"><h1>Contacto comercial</h1><p>Escríbenos sobre productos, pedidos o acceso profesional.</p></div>
<div class="contact-layout">
<div class="contact-form-panel">
<form id="consulta-form" hidden>
<ol class="contact-progress" aria-label="Pasos de la consulta">{steps}</ol>
<p class="search-sr-only" id="progreso" aria-live="polite"></p>
<fieldset data-estado="0"><legend tabindex="-1">¿En qué podemos ayudarte?</legend>
<div class="contact-choices">{choices}</div><p class="contact-error" id="error-motivo" hidden></p></fieldset>
<fieldset data-estado="1" hidden><legend tabindex="-1">Cuéntanos qué necesitas</legend>
<p class="contact-note" id="consulta-ayuda"></p>
<div class="contact-fields"><div class="contact-product-fields">
<div><label for="consulta-gama">Gama de interés <small>(opcional)</small></label><select name="gama" id="consulta-gama"><option value="">Sin especificar</option>{opts}</select></div>
<div><label for="consulta-ref">Producto o referencia <small>(opcional)</small></label><input id="consulta-ref" name="referencia" maxlength="180" autocomplete="off"></div>
</div>
<div><label for="consulta-mensaje">Mensaje</label><textarea id="consulta-mensaje" name="mensaje" rows="4" required maxlength="1600" aria-describedby="error-mensaje"></textarea><p class="contact-error" id="error-mensaje" hidden></p></div></div>
</fieldset>
<fieldset data-estado="2" hidden><legend tabindex="-1">¿Cómo podemos contactarte?</legend>
<div class="contact-fields contact-pair"><div><label for="consulta-nombre">Nombre</label><input id="consulta-nombre" name="nombre" required maxlength="100" autocomplete="name" aria-describedby="error-nombre"><p class="contact-error" id="error-nombre" hidden></p></div>
<div><label for="consulta-empresa">Empresa <small>(opcional)</small></label><input id="consulta-empresa" name="empresa" maxlength="120" autocomplete="organization"></div>
<div><label for="consulta-email">Correo electrónico</label><input type="email" id="consulta-email" name="correo" required maxlength="200" autocomplete="email" aria-describedby="error-correo"><p class="contact-error" id="error-correo" hidden></p></div>
<div><label for="consulta-tel">Teléfono <small>(opcional)</small></label><input type="tel" id="consulta-tel" name="telefono" maxlength="40" autocomplete="tel"></div></div>
</fieldset>
<fieldset data-estado="3" hidden><legend tabindex="-1">Revisa tu mensaje</legend>
<p class="contact-note">Al abrir el borrador, podrás enviar el mensaje desde tu aplicación de correo.</p><div class="contact-fields"><div><label for="consulta-texto">Mensaje preparado</label><textarea id="consulta-texto" rows="7" readonly></textarea></div></div></fieldset>
<div class="contact-form-actions">
<button type="button" class="button quiet" id="consulta-atras" hidden>{icon('arrow')} Atrás</button>
<button type="submit" class="button primary contact-next" id="consulta-avanzar">Continuar {icon('arrow')}</button>
<a class="button primary" id="consulta-correo" href="mailto:info@semillasiluro.com" hidden>Abrir borrador en correo {icon('arrow')}</a>
</div>
<div class="contact-form-secondary" id="consulta-alternativas" hidden><button type="button" class="plain" id="consulta-copiar">Copiar mensaje</button><button type="button" class="plain" id="consulta-descargar">Descargar borrador</button></div>
<p class="contact-note" id="consulta-status" aria-live="polite"></p><p class="contact-privacy"><a href="{PRIVACY}">Política de privacidad</a></p>
</form>
<p class="contact-fallback">Puedes escribirnos a <a href="mailto:info@semillasiluro.com">info@semillasiluro.com</a> para preparar tu consulta.</p>
</div>
<section class="contact-location" id="datos-contacto" aria-labelledby="ubicacion-titulo">
<figure class="contact-map">
<img id="mapa-dosrius" src="assets/foto/mapa-dosrius.webp" width="1024" height="730" decoding="async" alt="Mapa de Dosrius y el Polígono Industrial Can Ribot">
<a class="contact-map-pin" href="{MAP}" aria-label="Ver Semillas Iluro en Google Maps"><span class="contact-pin-icon"><img src="assets/favicon.png" width="30" height="30" alt=""></span><span class="contact-map-name">Semillas Iluro</span></a>
<button class="contact-map-zoom" type="button" id="mapa-acercar" aria-label="Vista de cerca del mapa" title="Acercar mapa" aria-controls="mapa-dosrius" aria-pressed="false" hidden>+</button>
<figcaption><a href="https://www.icgc.cat/es/Geoinformacion-y-mapas/Servicio-de-Mapa-Base">Mapa base © ICGC</a> · <a href="https://creativecommons.org/licenses/by/4.0/deed.es">CC BY 4.0</a></figcaption>
</figure>
<div class="contact-location-body"><div class="contact-address">
<h2 id="ubicacion-titulo">Dónde encontrarnos</h2>
<address>Polígono Industrial Can Ribot<br>Carrer de les Cosidores<br>08319 Dosrius, Barcelona</address>
<a class="button outline contact-directions" href="{h(directions)}">{icon('route')} Cómo llegar</a>
</div>
<div class="contact-hours"><h3>Horario publicado</h3><dl><div><dt>Lunes a jueves</dt><dd>8:00–17:00</dd></div><div><dt>Viernes</dt><dd>8:00–14:00</dd></div><div><dt>Fin de semana</dt><dd>Cerrado</dd></div></dl>
<div class="contact-direct"><a class="contact-phone" href="{PHONE}">93 791 80 25</a><a class="contact-mail" href="mailto:info@semillasiluro.com">info@semillasiluro.com</a></div>
</div></div>
</section>
</div></div>'''

def portal_shell(title,description,content,demo=False):
    scripts=['portal-datos.js','portal-demo.js','portal.js'] if demo else ['portal.js']
    files='\n'.join(f'<script defer src="assets/{name}"></script>' for name in scripts)
    icons={
        'catalogue':'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
        'basket':'m4 10 2 9h12l2-9M3 10h18M8 10l4-6 4 6m-6 3v3m4-3v3',
        'orders':'M8 4h8l3 3v13H5V4h3zm7 0v4h4M8 12h8m-8 4h5',
        'back':'M19 12H5m6-6-6 6 6 6',
    }

    def icon(name):
        return f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="{icons[name]}"/></svg>'

    return f'''<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#064b2e">
<title>{h(title)}</title><meta name="description" content="{h(description)}">
<link rel="icon" href="assets/favicon.png"><link rel="stylesheet" href="assets/iluro.css">
<link rel="stylesheet" href="assets/portal.css">
{files}</head><body class="portal-document">
<a class="skip" href="#contenido">Saltar al contenido</a>
<header class="purchase-header">
<div class="purchase-top"><div class="wrap purchase-top-inner">
<div class="purchase-identity"><img src="assets/logo.png" width="136" height="50" alt="Semillas Iluro"><span>Portal de compras</span></div>
<a class="purchase-public" href="index.html">{icon('back')}<span>Volver a la web</span></a>
</div></div>
<div class="purchase-nav-row" id="portal-navigation" hidden><div class="wrap purchase-nav-inner">
<nav class="portal-nav" aria-label="Portal de compras">
<a href="#oferta" data-view="oferta">{icon('catalogue')} Catálogo</a>
<a href="#pedido" data-view="pedido">{icon('basket')} Cesta <span id="portal-cart-count">0</span></a>
<a href="#historial" data-view="historial">{icon('orders')} Mis pedidos</a></nav>
<div class="portal-account"><span id="portal-company"></span><button type="button" class="plain" id="portal-logout"><span class="portal-logout-long">Cerrar sesión</span><span class="portal-logout-short" aria-hidden="true">Salir</span></button></div>
</div><p class="wrap portal-error" id="portal-account-error" role="alert" hidden></p></div>
</header>
<main id="contenido">{content}</main>
<footer class="portal-footer"><div class="wrap"><span>Semillas Iluro, S.L.U.</span><a href="contacto.html">Contacto comercial</a><a href="{PRIVACY}">Privacidad</a></div></footer>
</body></html>'''


def access_page():
    return f'''<div class="wrap portal-access">
<section class="portal-login-layout" aria-labelledby="portal-login-title">
<figure class="portal-login-photo">{img(DATA['hero'],'Cultivos de Semillas Iluro',priority=True)}</figure>
<div class="portal-login-panel">
<h1 id="portal-login-title">Acceso profesional</h1>
<p class="portal-subtle" id="portal-login-note">Demo. Usa un correo y una contraseña inventados.</p>
<form id="portal-login" method="post">
<label for="portal-email">Correo electrónico</label>
<input id="portal-email" name="email" type="email" autocomplete="username" required maxlength="200">
<label for="portal-password">Contraseña</label>
<input id="portal-password" name="password" type="password" autocomplete="current-password" required maxlength="200">
<p id="login-error" class="portal-error" role="alert" hidden></p>
<button type="submit" class="button primary">Iniciar sesión</button>
</form>
<noscript><p>Activa JavaScript para entrar en el portal.</p></noscript>
</div></section></div>{portal_page(embedded=True)}'''


def portal_page(embedded=False):
    hidden=' hidden' if embedded else ''
    return f'''<div class="wrap portal-workspace"{hidden}>
<p id="portal-start" role="status">Abriendo el portal profesional…</p>
<noscript><p>Activa JavaScript para consultar la oferta y preparar un pedido.</p></noscript>
<div id="portal-app" hidden>
<p class="portal-demo-notice"><strong>Demostración</strong><span>Stock y precios simulados. Los pedidos son de prueba.</span></p>
<p class="search-sr-only" id="portal-status" role="status" aria-atomic="true"></p>
<section class="portal-view" id="oferta" aria-labelledby="oferta-titulo">
<div class="portal-inventory-title"><div><h1 id="oferta-titulo" tabindex="-1">Oferta profesional</h1><p>Localiza tus referencias, consulta el stock y prepara tu pedido.</p></div>
<figure>{img(DATA['hero'],'',priority=False)}</figure></div>
<div class="portal-catalogue-tools" id="oferta-controles">
<div class="portal-catalogue-top"><div class="portal-view-switch" role="group" aria-label="Vista del catálogo">
<button type="button" class="portal-layout-option" data-layout="cards" aria-pressed="false">Tarjetas</button>
<button type="button" class="portal-layout-option" data-layout="table" aria-pressed="false">Tabla</button>
<button type="button" class="portal-layout-option" data-layout="list" aria-pressed="true">Lista</button>
</div><p id="oferta-resultados" class="portal-subtle" role="status"></p></div>
<form class="portal-filters" role="search">
<div><label for="oferta-buscar">Buscar en la oferta</label><input id="oferta-buscar" type="search" placeholder="Nombre o ref." autocomplete="off"></div>
<div><label for="oferta-familia">Familia</label><select id="oferta-familia"><option value="">Todas</option></select></div>
<div><label for="oferta-formato">Formato</label><select id="oferta-formato"><option value="">Todos</option></select></div>
<label class="portal-stock-filter"><input id="oferta-con-stock" type="checkbox"> Solo con stock</label>
</form>
<button id="oferta-limpiar" class="plain" type="button" hidden>Limpiar filtros</button>
</div>
<div id="oferta-lista"></div>
<nav id="oferta-paginas" class="portal-pagination" aria-label="Páginas de la oferta" hidden>
<button type="button" class="button outline" id="oferta-anterior" aria-label="Página anterior">←</button><span id="oferta-pagina" role="status"></span>
<button type="button" class="button outline" id="oferta-siguiente" aria-label="Página siguiente">→</button></nav>
</section>
<section class="portal-view" id="pedido" aria-labelledby="pedido-titulo" hidden>
<div class="portal-section-head"><div><h1 id="pedido-titulo" tabindex="-1">Tu cesta</h1><p>Revisa las cantidades y elige cómo quieres recibirlo.</p></div><a class="button outline" href="#oferta">Seguir comprando</a></div>
<p class="portal-confirmation" id="pedido-aviso" role="status" hidden></p>
<p class="portal-empty" id="pedido-vacio" hidden>Tu pedido está vacío. Elige alguna referencia de la oferta para empezar.</p>
<div id="pedido-contenido" class="portal-order-layout" hidden>
<div><ul id="pedido-lista" class="portal-cart-list"></ul></div>
<form class="portal-order-summary" id="pedido-form">
<h3>Resumen del pedido</h3>
<label for="pedido-entrega">Modalidad de entrega</label>
<select id="pedido-entrega" name="delivery"><option value="pickup">Recogida en Dosrius</option><option value="shipping">Envío a mi negocio</option></select>
<div id="pedido-postal-grupo" hidden><label for="pedido-postal">Código postal de ejemplo</label><input id="pedido-postal" name="postal" inputmode="numeric" pattern="[0-9]{{5}}" maxlength="5" autocomplete="off"></div>
<label for="pedido-nota">Observaciones <small>(opcional)</small></label><textarea id="pedido-nota" name="note" rows="2" maxlength="300"></textarea>
<div class="portal-subtotal"><span>Subtotal de prueba<span id="pedido-unidades"></span><small>Sin impuestos ni portes</small></span><strong id="pedido-subtotal"></strong></div>
<p class="portal-subtle">El pedido se registra en la demo. Usa datos de ejemplo.</p>
<p class="portal-error" id="pedido-error" role="alert" hidden></p>
<button type="submit" class="button primary">Registrar pedido de prueba</button>
</form>
</div>
</section>
<section class="portal-view" id="historial" aria-labelledby="historial-titulo" hidden>
<div class="portal-section-head"><div><h1 id="historial-titulo" tabindex="-1">Historial de pedidos</h1><p>Consulta los pedidos de prueba registrados con esta cuenta.</p></div><a class="button outline" href="#oferta">Ver oferta</a></div>
<p class="portal-confirmation" id="pedido-confirmacion" tabindex="-1" hidden></p>
<div class="portal-history-layout"><div id="portal-orders"></div>
<aside class="portal-csv" aria-labelledby="portal-csv-title"><h3 id="portal-csv-title">Importar desde CSV</h3>
<p class="portal-subtle" id="portal-csv-help">Usa las columnas código y unidades.</p>
<a class="button outline" download="pedido-semillas-iluro.csv" href="data:text/csv;charset=utf-8,codigo%3Bunidades%0AH415%3B4%0A">Descargar plantilla</a>
<label for="portal-csv-input">Archivo CSV</label><input id="portal-csv-input" type="file" accept=".csv,text/csv" aria-describedby="portal-csv-help">
<p class="portal-error" id="portal-csv-error" role="status" hidden></p></aside></div>
</section>
</div></div>'''


def news():
    stories=[('Iberflora 2024','23 de septiembre de 2024',DATA['trade'],'Semillas Iluro presentó sus gamas en el pabellón 6 de Iberflora, stand F158.','/feria-internacional-iberflora_2024/'),('Nuevas instalaciones','10 de enero de 2024',DATA['work'],'La empresa anunció la ampliación de su espacio de trabajo, con un invernadero y un camión de reparto propio.','/nuevas-instalaciones/'),('Iberflora 2023','4 de octubre de 2023',None,'Participación de Semillas Iluro en el encuentro profesional de jardinería.','/feria-internacional-iberflora_2023/'),('Iberflora 2022','4 de octubre de 2022',None,'Regreso al certamen para mostrar novedades al sector.','/fera-internacional-iberflora_2022/')]
    entries=''.join(f'''<article class="news-item">{img(photo,title) if photo else ''}<div><p class="place">{date}</p><h2>{title}</h2><p>{text}</p><a class="text-link" href="{H+slug}">Leer publicación original</a></div></article>''' for title,date,photo,text,slug in stories)
    return f'''<section class="wrap news-shell">{bread(('Noticias',None))}<div class="page-heading"><h1>Noticias</h1><p>Ferias e instalaciones de Semillas Iluro.</p></div>{entries}<a class="text-link" href="{H}/noticias/">Más publicaciones de la empresa</a></section>'''


def legal():
    return f'''<section class="wrap legal-shell">{bread(('Información legal',None))}<div class="page-heading"><h1>Información legal</h1></div><p>Semillas Iluro, S.L.U. · NIF B60112026.</p><p>Polígono Industrial Can Ribot, 08319 Dosrius, Barcelona.</p><p><a href="mailto:info@semillasiluro.com">info@semillasiluro.com</a> · <a href="{PHONE}">93 791 80 25</a></p><p>El formulario genera un borrador de correo en tu dispositivo.</p><p><a class="text-link" href="{PRIVACY}">Consultar la política de privacidad publicada por Semillas Iluro</a></p></section>'''


def write(path,html):
    target=DIST/path
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(html,encoding='utf-8')


def build_search_content():
    family_keywords={'plantas':'planta ornamental exterior arbustos rosales', 'arboles-frutales':'árbol árboles cítricos frutales limoneros naranjos',
        'cactus-y-suculentas':'cactus cactáceas suculenta crasa', 'plantios':'plantel plantones planteles huerto Orto Mio'}
    categories=[{'title':c['name'],'url':f"familias/{c['slug']}/index.html",'id':c['id'],'keywords':family_keywords.get(c['slug'],'')} for c in FAMILIES]
    catalogues=[{'title':d['name'],'url':d['url'],'description':f"PDF · {d['pages']} páginas",'keywords':'catálogo campaña pdf descarga'} for d in DATA['pdf']]
    pages=[
        {'title':'Sobre Semillas Iluro','url':'empresa.html','description':'Quiénes somos y qué ofrecemos','keywords':'empresa proveedor mayorista jardinería vivero producción distribución instalaciones'},
        {'title':'Horario y ubicación','url':'contacto.html#datos-contacto','description':'Dirección y horario en Dosrius, Barcelona','keywords':'horario hora apertura viernes lunes sábado domingo mapa ubicación dirección can ribot dos ríos'},
        {'title':'Contacto comercial','url':'contacto.html','description':'Consulta, teléfono y correo electrónico','keywords':'contacto llamar teléfono email correo presupuesto enviar consulta pedidos ayuda atención ventas comercial'},
        {'title':'Acceso profesional','url':ACCESS,'description':'Cuenta y registro de la tienda profesional','keywords':'profesional registro iniciar sesión iniciar sesion cuenta tienda pedidos compra comprar precios'},
        {'title':'Noticias','url':'noticias.html','description':'Iberflora, ferias e instalaciones','keywords':'noticias novedades actualidad feria evento stand iberflora ampliación invernadero'},
        {'title':'Información legal y privacidad','url':'legal.html','description':'Titular y política de privacidad','keywords':'información cif nif privacidad legal cookies condiciones datos titular'},
        {'title':'Catálogos de campaña','url':'catalogos.html','description':'Todos los catálogos PDF','keywords':'catálogo catálogos pdf descargar campañas'},
    ]
    data={'categories':categories,'catalogues':catalogues,'pages':pages}
    target=DIST/'assets'/'busqueda-contenido.js'
    target.write_text('window.iluroSearchContent = '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')


def main():
    from servir import load_offers

    build_search_content()
    offer_data=json.dumps(list(load_offers().values()),ensure_ascii=False,separators=(',',':'))
    (DIST/'assets'/'portal-datos.js').write_text('window.iluroDemoOffers = '+offer_data+';\n',encoding='utf-8')
    write('index.html',shell('Semillas y plantas al por mayor | Semillas Iluro','Semillas, plantíos y planta ornamental para profesionales. Consulta el catálogo de Semillas Iluro.',home(),styles=('tarjetas-producto.css',)))
    write('catalogo.html',shell('Catálogo profesional | Semillas Iluro','Consulta el catálogo público de semillas, plantíos y plantas al por mayor.',catalogue(),'catalogo',scripts=('catalogo-datos.js','catalogo.js'),styles=('tarjetas-producto.css','catalogo.css',)))
    write('catalogos.html',shell('Catálogos PDF | Semillas Iluro','Catálogos de campaña de Semillas Iluro y sus marcas.',f'''<section class="wrap pdf-shell">{bread(('Catálogos PDF',None))}<div class="page-heading"><h1>Catálogos de campaña</h1><p>Consulta las publicaciones de Orto Mio, Giromagi y las colecciones de bulbos.</p></div>{catalog_documents()}</section>''','catalogos'))
    write('empresa.html',shell('Empresa | Semillas Iluro','Distribución profesional de semillas, plantíos y plantas desde Dosrius.',company(),'empresa'))
    write('noticias.html',shell('Noticias | Semillas Iluro','Información de Semillas Iluro sobre ferias e instalaciones.',news(),'empresa'))
    write('contacto.html',shell('Contacto comercial | Semillas Iluro','Consulta a Semillas Iluro por referencias y gamas de producto.',contact(),'contacto',scripts=('consulta.js',),styles=('contacto.css',)))
    write(ACCESS,portal_shell('Acceso profesional | Semillas Iluro','Accede a la oferta profesional de Semillas Iluro.',access_page(),demo=True))
    write('portal.html',portal_shell('Portal profesional | Semillas Iluro','Oferta, pedidos e historial de Semillas Iluro.',portal_page()))
    write('legal.html',shell('Información legal | Semillas Iluro','Información de la empresa y enlace a su política de privacidad.',legal()))
    for family in FAMILIES:
        write(f'familias/{family["slug"]}/index.html',shell(f'{family["label"]} al por mayor | Semillas Iluro',family['desc'],pillar(family),'catalogo','../../'))


if __name__=='__main__': main()
