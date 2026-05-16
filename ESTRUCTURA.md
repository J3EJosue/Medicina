# Estructura del Proyecto: Medicina (PharmaSearch)

Este documento detalla la arquitectura, directorios y propósito de los archivos clave del proyecto. El proyecto está construido con **Astro** y **React**, y su objetivo principal es buscar y comparar precios de medicamentos en diferentes farmacias de Guatemala utilizando Web Scraping en tiempo real y transmisión de datos a través de Server-Sent Events (SSE).

## 📁 Árbol de Directorios

```text
/
├── public/                 # Archivos estáticos (imágenes, iconos, manifest PWA, sw.js)
├── src/                    # Código fuente principal de la aplicación
│   ├── components/         # Componentes de React interactivos
│   │   ├── ui/             # Componentes genéricos de interfaz (Botones, Inputs)
│   │   │   ├── Button.tsx
│   │   │   └── Input.tsx
│   │   ├── PharmacyCard.tsx    # Tarjeta para mostrar el resultado de un medicamento
│   │   ├── SearchInterface.tsx # Lógica principal del buscador y UI
│   │   └── ThemeToggle.tsx     # Botón para cambiar entre Modo Claro y Oscuro
│   │
│   ├── layouts/            # Plantillas maestras de Astro
│   │   └── Layout.astro        # Estructura HTML base, configuración PWA y tipografías
│   │
│   ├── lib/                # Lógica de negocio, utilidades y scrapers
│   │   ├── scrapers/       # Módulos de web scraping por farmacia
│   │   │   ├── cruzverde.ts    # Lógica de scraping para Cruz Verde
│   │   │   ├── galeno.ts       # Lógica de scraping para Farmacias Galeno
│   │   │   ├── meykos.ts       # Lógica de scraping para Meykos
│   │   │   └── types.ts        # Interfaces comunes para los scrapers
│   │   ├── cache.ts            # Sistema de caché en memoria para resultados de búsqueda
│   │   ├── medicines-db.ts     # Base de datos local (nombres de medicamentos) para autocompletado
│   │   ├── normalize.ts        # Funciones para normalizar consultas (quitar tildes, espacios)
│   │   └── utils.ts            # Utilidades generales (ej. concatenación de clases Tailwind)
│   │
│   ├── pages/              # Rutas de la aplicación (Páginas y APIs)
│   │   ├── api/            # Endpoints del backend (Server-side)
│   │   │   ├── search-stream.ts # Endpoint principal (SSE) que emite resultados en tiempo real
│   │   │   └── suggest.ts       # Endpoint para sugerencias de autocompletado del buscador
│   │   └── index.astro          # Página principal de la aplicación (Home)
│   │
│   ├── styles/             # Estilos globales
│   │   └── global.css          # CSS base y directivas de Tailwind
│   │
│   └── types/              # Definiciones globales de TypeScript
│       └── medicine.ts         # Interfaces como `ScraperResult`
│
├── .gitignore              # Archivos excluidos del control de versiones git
├── astro.config.mjs        # Configuración principal de Astro (integraciones, adaptadores)
├── package.json            # Dependencias del proyecto y scripts (dev, build)
├── tsconfig.json           # Configuración del compilador de TypeScript
└── README.md               # Documentación general del repositorio
```

## 🧠 Descripción de los Módulos Principales

### 1. El Flujo de Búsqueda (El Buscador)
El corazón de la aplicación se encuentra en `src/components/SearchInterface.tsx`. 
* Cuando el usuario escribe, el componente consulta `/api/suggest.ts` para mostrar sugerencias de autocompletado.
* Cuando el usuario envía la búsqueda, se establece una conexión **EventSource (SSE)** con `src/pages/api/search-stream.ts`.
* Esto permite recibir los resultados de cada farmacia progresivamente (a medida que van estando listos), sin hacer que el usuario espere a que todas las farmacias respondan.

### 2. Scrapers (`src/lib/scrapers/`)
Cada farmacia tiene su propio archivo de lógica. Todas implementan una misma interfaz `Scraper` definida en `types.ts`.
* Al separar la lógica de cada farmacia, si el API o la página de una farmacia cambia, solo debes modificar su archivo correspondiente sin afectar a las demás.
* El archivo `galeno.ts` incluye lógica especial de pre-calentamiento (warmup) para conexiones SSL antiguas, la cual es ejecutada desde `search-stream.ts` para mejorar la velocidad.

### 3. Caché (`src/lib/cache.ts`)
Para evitar realizar múltiples consultas HTTP (scraping) seguidas de la misma medicina, el sistema guarda temporalmente en memoria del servidor las búsquedas. Si se vuelve a buscar lo mismo dentro de los próximos minutos, devuelve instantáneamente el contenido desde la memoria.

### 4. Estilos y Componentes de Interfaz
* Se utiliza **Tailwind CSS** para todo el estilado, con sus directivas configuradas para vite.
* Los componentes bajo `components/ui/` (`Button.tsx` y `Input.tsx`) están diseñados de forma abstracta usando la función `cn` de `lib/utils.ts` para mezclar clases limpiamente, inspirados en el ecosistema "shadcn/ui".

## 🚀 Arquitectura en Ejecución

1. El usuario entra a `index.astro` (Se renderiza la UI).
2. React hidrata el cliente y monta `SearchInterface.tsx`.
3. El frontend manda peticiones GET al backend (Astro `server` mode).
4. El backend se encarga de realizar la comunicación externa a las farmacias evadiendo problemas de CORS, unifica la data, la ordena y la despacha al cliente.
