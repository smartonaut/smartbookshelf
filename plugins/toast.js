import Vue from "vue"
import Toast from "vue-toastification"
import "vue-toastification/dist/index.css"

const options = {
  hideProgressBar: true,
  position: 'bottom-center',
  transition: 'Vue-Toastification__fade',
  maxToasts: 4,
  toastClassName: ['bb-tv-toast'],
  bodyClassName: ['bb-tv-toast-body']
}

Vue.use(Toast, options)
