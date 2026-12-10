import { searchAnime, GenreEnum, StatusEnum, TypeEnum, OrderEnum } from "animeav1-scraper";

type SearchOptions = Parameters<typeof searchAnime>[0];
type QueryValue = string | string[] | undefined;

const parseQueryArray = (value: QueryValue) => {
  if (value === undefined) {
    return [];
  }
  return (Array.isArray(value) ? value : [value]).flatMap(item => item.split(","));
};

const firstQueryValue = (value: QueryValue) => Array.isArray(value) ? value[0] : value;

const genres = Object.values(GenreEnum);
const statuses = Object.values(StatusEnum);
const types = Object.values(TypeEnum);
const orders = Object.values(OrderEnum);

export default defineEventHandler(async (event) => {
  const params = getQuery(event) as Record<string, QueryValue>;
  const query = firstQueryValue(params.query);
  const order = firstQueryValue(params.order);
  const page = Number(firstQueryValue(params.page)) || 1;
  const filterTypes = parseQueryArray(params.types);
  const filterGenres = parseQueryArray(params.genres);
  const filterStatuses = parseQueryArray(params.statuses);

  if (order && !orders.includes(order)) {
    throw createError({
      status: 400,
      message: `Orden no válido: ${order}`,
      data: { success: false, error: `Orden no válido: ${order}`, hint: orders }
    });
  }

  const invalidTypes = filterTypes.filter(type => !types.includes(type));
  if (invalidTypes.length) {
    throw createError({
      status: 400,
      message: `Tipos no válidos: ${invalidTypes.join(", ")}`,
      data: { success: false, error: `Tipos no válidos: ${invalidTypes.join(", ")}`, hint: types }
    });
  }

  const invalidGenres = filterGenres.filter(genre => !genres.includes(genre));
  if (invalidGenres.length) {
    throw createError({
      status: 400,
      message: `Géneros no válidos: ${invalidGenres.join(", ")}`,
      data: { success: false, error: `Géneros no válidos: ${invalidGenres.join(", ")}`, hint: genres }
    });
  }

  const invalidStatuses = filterStatuses.filter(status => !statuses.includes(status));
  if (invalidStatuses.length) {
    throw createError({
      status: 400,
      message: `Estados no válidos: ${invalidStatuses.join(", ")}`,
      data: { success: false, error: `Estados no válidos: ${invalidStatuses.join(", ")}`, hint: StatusEnum }
    });
  }

  if (filterGenres.length > 4) {
    throw createError({
      status: 400,
      message: "Solo se permite un máximo de 4 géneros",
      data: { success: false, error: "Solo se permite un máximo de 4 géneros" }
    });
  }

  const orderKeyMap: Record<string, NonNullable<SearchOptions["order"]>> = {
    default: "Predeterminado",
    score: "Puntuación",
    popular: "Populares",
    title: "Título",
    latest_added: "Últimos Agregados",
    latest_released: "Últimos Estrenos"
  };
  const mappedOrder = orderKeyMap[order || "default"];

  const search = await searchAnime({
    ...(query ? { query } : {}),
    ...(filterTypes.length ? { types: filterTypes as SearchOptions["types"] } : {}),
    ...(filterGenres.length ? { genres: filterGenres as SearchOptions["genres"] } : {}),
    ...(filterStatuses.length ? { statuses: filterStatuses as SearchOptions["statuses"] } : {}),
    order: mappedOrder,
    page
  });
  if (!search || !search?.media?.length) {
    throw createError({
      status: 404,
      message: "No se han encontrado resultados en la búsqueda",
      data: { success: false, error: "No se han encontrado resultados en la búsqueda" }
    });
  }
  return {
    success: true,
    // Added for compatibility with previous versions that used "foundPages"
    data: { ...search, foundPages: search.totalPages }
  };
});

defineRouteMeta({
  openAPI: {
    tags: ["Search"],
    summary: "Busca animes con texto y/o filtros",
    description: "Ejecuta una búsqueda de animes utilizando una consulta de texto y/o filtros.",
    parameters: [
      {
        name: "query",
        in: "query",
        summary: "La consulta de texto.",
        example: "isekai",
        required: false,
        schema: {
          type: "string"
        }
      },
      {
        name: "types",
        in: "query",
        summary: "Tipos de anime.",
        description: "Puede repetirse para indicar varios tipos.",
        style: "form",
        explode: true,
        required: false,
        example: ["tv-anime", "ova"],
        schema: {
          type: "array",
          items: {
            type: "string",
            enum: ["tv-anime", "pelicula", "especial", "ova", "ona"]
          }
        }
      },
      {
        name: "genres",
        in: "query",
        summary: "Géneros de anime (máximo 4).",
        description: "Puede repetirse para indicar varios géneros.",
        style: "form",
        explode: true,
        required: false,
        example: ["accion", "aventura"],
        schema: {
          type: "array",
          items: {
            type: "string",
            enum: [
              "accion", "aventura", "ciencia-ficcion",
              "comedia", "deportes", "drama",
              "fantasia", "misterio", "recuentos-de-la-vida",
              "romance", "seinen", "shoujo",
              "shounen", "sobrenatural", "suspenso",
              "terror", "antropomorfico", "artes-marciales",
              "carreras", "detectives", "ecchi",
              "elenco-adulto", "escolares", "espacial",
              "gore", "gourmet", "harem",
              "historico", "idols-hombre", "idols-mujer",
              "infantil", "isekai", "josei",
              "juegos-estrategia", "mahou-shoujo", "mecha",
              "militar", "mitologia", "musica",
              "parodia", "psicologico", "samurai",
              "shoujo-ai", "shounen-ai", "superpoderes",
              "vampiros"
            ]
          }
        }
      },
      {
        name: "statuses",
        in: "query",
        summary: "Estados de anime.",
        description: "Puede repetirse para indicar varios estados.",
        style: "form",
        explode: true,
        required: false,
        example: ["emision", "finalizado"],
        schema: {
          type: "array",
          items: {
            type: "string",
            enum: ["emision", "finalizado", "proximamente"]
          }
        }
      },
      {
        name: "order",
        in: "query",
        summary: "Especificar el orden de los resultados.",
        example: "default",
        required: false,
        schema: {
          type: "string",
          enum: ["default", "score", "popular", "title", "latest_added", "latest_released"],
          default: "default"
        }
      },
      {
        name: "page",
        in: "query",
        summary: "El número de página.",
        example: 1,
        required: false,
        schema: {
          type: "number"
        }
      }
    ],
    responses: {
      200: {
        description: "Retorna un objeto con varios atributos, incluyendo \"previousPage\" y \"nextPage\", que indican si hay más páginas de resultados disponibles antes o después de la página actual. El atributo \"totalPages\" indica cuántas páginas de resultados se encontraron en total. El atributo \"data\" es un arreglo que contiene objetos con información detallada sobre cada anime encontrado. Cada objeto contiene información como el título, la portada, el sinopsis, el slug, el tipo y la url del anime.",
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                success: { type: "boolean", example: true },
                data: {
                  type: "object",
                  properties: {
                    currentPage: { type: "number", example: 1 },
                    hasNextPage: { type: "boolean" },
                    previousPage: { type: "string", nullable: true },
                    nextPage: { type: "string", nullable: true },
                    totalPages: { type: "number", example: 10 },
                    totalResults: { type: "number", example: 100 },
                    media: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          id: { type: "number" },
                          title: { type: "string" },
                          cover: { type: "string" },
                          synopsis: { type: "string" },
                          slug: { type: "string" },
                          type: { type: "string" },
                          url: { type: "string" }
                        },
                        required: ["id", "title", "cover", "synopsis", "slug", "type", "url"]
                      }
                    }
                  },
                  required: [
                    "currentPage",
                    "hasNextPage",
                    "previousPage",
                    "nextPage",
                    "totalPages",
                    "totalResults",
                    "media"
                  ]
                }
              },
              required: ["success", "data"]
            }
          }
        }
      },
      404: {
        description: "No se han encontrado resultados en la búsqueda.",
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                error: { type: "boolean", example: true },
                url: { type: "string" },
                statusCode: { type: "number", example: 404 },
                statusMessage: { type: "string" },
                message: { type: "string" },
                data: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: false },
                    error: { type: "string" }
                  },
                  required: ["success", "error"]
                }
              },
              required: ["error", "url", "statusCode", "statusMessage", "message", "data"]
            }
          }
        }
      },
      400: {
        description: "Los parámetros de búsqueda no son válidos.",
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                error: { type: "boolean", example: true },
                url: { type: "string" },
                statusCode: { type: "number", example: 400 },
                statusMessage: { type: "string" },
                message: { type: "string" },
                data: {
                  type: "object",
                  properties: {
                    success: { type: "boolean", example: false },
                    error: { type: "string" },
                    hint: {
                      type: ["array", "object"],
                      oneOf: [
                        { type: "array", items: { type: "string" } },
                        { type: "object" }
                      ]
                    }
                  },
                  required: ["success", "error"]
                }
              },
              required: ["error", "url", "statusCode", "statusMessage", "message", "data"]
            }
          }
        }
      }
    }
  }
});
