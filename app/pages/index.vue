<script setup lang="ts">
import type { AnyApiReferenceConfiguration } from "@scalar/types/api-reference";

const configuration: AnyApiReferenceConfiguration = {
  darkMode: true,
  hideModels: false,
  metaData: {
    title: SITE.title,
    description: SITE.description,
    version: SITE.version
  },
  defaultOpenAllTags: true,
  defaultHttpClient: {
    targetKey: "js",
    clientKey: "fetch"
  },
  documentDownloadType: "none",
  url: "/openapi.json",
  expandAllResponses: true,
  theme: "fastify"
};
</script>

<template>
  <main>
    <ScalarApiReference :configuration="configuration" />
  </main>
</template>
