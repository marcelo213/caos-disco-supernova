# Caos Disco — Supernova 2027 (Embudo de Venta de Entradas + Pase QR)

Aplicación web *mobile-first* de venta de entradas para eventos nocturnos en Lima Sur (**Caos Disco — Supernova 2027**). Diseñada originalmente en **Google Stitch** y transformada en un embudo interactivo completo con **HTML5, Tailwind CSS y JavaScript Vanilla (ES6+)**, lista para desplegar en Vercel o Netlify.

> **Demo en vivo:** _(Agrega aquí tu URL de Vercel o Netlify cuando despliegues este proyecto)_

## Funcionalidades implementadas

- **Embudo de ventas en 3 pasos + navegación real:** Landing de preventa (`#landing`) → Selector de entradas y cantidad (`#entradas`) → Checkout y pago (`#checkout`) con soporte de botón Atrás del navegador.
- **Cuenta regresiva en tiempo real** hacia la fecha de apertura del evento.
- **Selector dinámico de zonas y cantidad (`1` a `10`):** calcula totales en Soles (`S/`) al instante y sincroniza el resumen en el Checkout y en los enlaces pre-llenados de **WhatsApp**.
- **Checkout con validación real:** valida nombre completo, DNI peruano (8 dígitos), celular WhatsApp (9 dígitos), y soporta **Yape** *(QR dinámico + copia rápida de número)* y **Tarjeta** *(auto-formato de número, vencimiento `MM/AA` y CVV)*.
- **Pase QR Digital escaneable + descarga en PNG:** genera un código QR único por compra (`CAOS-2027-XXXX`), permite descargar el ticket en formato `.png` listo para mostrar en puerta y enviarlo directo a WhatsApp.
- **Billetera local (`Mis pases`):** guarda los pases generados en `localStorage` para consultarlos nuevamente tras recargar la página.

## Estructura del proyecto

```text
caos-disco/
├── assets/
│   ├── logo-caos.png       # Logotipo extraído y optimizado (en vez de base64 inline)
│   └── image_1..6.png      # Fotografías del evento y zonas VIP
├── index.html              # Embudo unificado con tokens de diseño Caos Disco
├── app.js                  # Estado, routing por hash, validación, QR y descarga PNG
└── README.md               # Documentación del proyecto
```

## Cómo probarlo en local

Levanta un servidor estático dentro de `caos-disco/`:

```bash
python -m http.server 5501
```

Y abre `http://localhost:5501` en tu navegador (puedes abrir DevTools `F12` en vista móvil para verlo exactamente como en un celular).
