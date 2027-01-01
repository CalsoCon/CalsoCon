<script setup lang="ts">
import { onMounted, ref } from 'vue';

type Convention = {
  id: string;
  name: string;
  slug: string;
};

const conventions = ref<Convention[]>([]);
const error = ref('');
const apiUrl = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:3001';

onMounted(async () => {
  try {
    const response = await fetch(`${apiUrl}/conventions`);
    if (!response.ok) {
      throw new Error('Unable to load conventions');
    }
    conventions.value = (await response.json()) as Convention[];
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Unable to load conventions';
  }
});
</script>

<template>
  <main class="admin">
    <h1>CalsoCon Admin</h1>
    <p v-if="error" class="error">{{ error }}</p>
    <ul>
      <li v-for="convention in conventions" :key="convention.id">
        {{ convention.name }} ({{ convention.slug }})
      </li>
    </ul>
  </main>
</template>
