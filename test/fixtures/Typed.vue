<template><div>{{ label }}</div></template>

<script setup lang="ts">
import { ref } from 'vue'
import { Ref } from 'vue'

const emit = defineEmits<{ (e: 'change', value: number): void }>()
const props = defineProps<{ label: string }>()

const counter: Ref<number> = ref(0)
watch(counter, () => {
  emit('change', counter.value)
})

console.log(props.label)
</script>
