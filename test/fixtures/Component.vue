<template>
  <div class="static" :class="{ active: isActive }">
    <my-button :disabled="true" class="a" id="b" title="c" @custom_event="onClick">Click</my-button>
    <span class="x" :class="'y'">{{ count }}</span>
  </div>
</template>
<script setup>
const emit = defineEmits(['custom_event'])
const p = defineProps({
    title: Object,
    count: Number,
})
defineOptions({ name: 'OtherName' })
const isActive = ref(false)
const count = computed(() => p.count)
const first = {
    a: 1,
    b: 2,
}
const second = {
    c: 3,
    d: 4,
}

function onClick() {
    emit('custom_event')
}
</script>
<style></style>
