<template>
  <button
    v-bind="$attrs"
    type="button"
    class="bb-tv-list-row"
    :class="{ 'bb-tv-list-row-selected': selected }"
    :aria-selected="selected ? 'true' : undefined"
    @mousedown.prevent
    @click="$emit('click', $event)"
  >
    <slot />
  </button>
</template>

<script>
export default {
  inheritAttrs: false,
  props: {
    selected: Boolean
  }
}
</script>
