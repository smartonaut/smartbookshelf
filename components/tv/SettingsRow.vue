<template>
  <button
    v-bind="$attrs"
    type="button"
    class="bb-tv-settings-row"
    :class="{ 'bb-tv-settings-row-selected': selected }"
    :role="roleName"
    :aria-checked="checked === null ? undefined : checked ? 'true' : 'false'"
    @mousedown.prevent
    @click="$emit('click', $event)"
  >
    <span class="bb-tv-settings-row-label">
      <slot name="label">{{ label }}</slot>
    </span>
    <span v-if="$slots.default" class="bb-tv-settings-row-control">
      <slot />
    </span>
  </button>
</template>

<script>
export default {
  inheritAttrs: false,
  props: {
    label: {
      type: String,
      default: ''
    },
    selected: Boolean,
    checked: {
      type: Boolean,
      default: null
    },
    roleName: {
      type: String,
      default: 'button'
    }
  }
}
</script>

<style scoped>
.bb-tv-settings-row {
  width: 100%;
  height: 56px;
  min-height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: #e6edf3;
  font: inherit;
  text-align: left;
  outline: none;
  transform: none;
  transition: background-color 160ms ease-out, border-color 160ms ease-out, box-shadow 160ms ease-out;
}

.bb-tv-settings-row-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 17px;
  line-height: 21px;
  font-weight: 400;
}

.bb-tv-settings-row-control {
  flex: 0 0 auto;
  margin-left: 24px;
}

.bb-tv-settings-row-selected,
.bb-tv-settings-row.webos-focused,
.bb-tv-settings-row:focus {
  border-color: #1ad691;
  background: #383838;
}

.bb-tv-settings-row.webos-focused,
.bb-tv-settings-row:focus {
  box-shadow: inset 0 0 0 1px #1ad691, 0 0 0 3px rgba(26, 214, 145, 0.18);
}
</style>
