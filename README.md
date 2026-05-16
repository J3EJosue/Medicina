# PharmaSearch GT - Comparador de Precios de Medicamentos

Aplicación web moderna para comparar precios de medicamentos en las principales farmacias de Guatemala.

## 🚀 Stack Tecnológico

- **Framework**: Astro.js
- **Styling**: Tailwind CSS
- **Lenguaje**: TypeScript
- **Iconos**: Lucide React
- **UI**: React Components

## 🛠️ Instalación y Uso

1.  **Instalar dependencias**:
    ```bash
    npm install
    ```

2.  **Iniciar servidor de desarrollo**:
    ```bash
    npm run dev
    ```

3.  **Construir para producción**:
    ```bash
    npm run build
    ```

## 🏗️ Estructura del Proyecto

- `src/components`: Componentes UI (React) y Astro.
- `src/lib/scrapers`: Lógica de scraping y simuladores (Mock).
- `src/pages/api`: Endpoints de API para búsqueda server-side.
- `src/types`: Definiciones de TypeScript.

## ⚠️ Nota sobre Scraping

Actualmente, el proyecto utiliza un **Mock Scraper** (datos simulados) como "Plan B" debido a las protecciones anti-bot (Cloudflare/WAF) de los sitios web de las farmacias.
Para habilitar scraping real, se requeriría configurar proxies rotativos o un servicio de scraping headless (como Puppeteer) en un entorno de servidor adecuado.

Los archivos en `src/lib/scrapers/` están preparados para implementar la lógica real cuando sea posible.

## 🎨 Diseño

El diseño sigue una estética moderna y limpia, con enfoque en la usabilidad móvil y la claridad de la información.
