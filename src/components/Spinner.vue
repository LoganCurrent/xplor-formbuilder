<template>
  <div class="loader-container">
    <div class="loader">Loading...</div>
  </div>
</template>
<style lang="scss" scoped>
.loader-container {
  width: 100%;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
}

.loader,
.loader:after {
  border-radius: 99rem;
  width: 10rem;
  height: 10rem;
}
.loader {
  font-size: 0.75rem;
  position: relative;
  text-indent: -9999em;
  border-top: 1.1em solid rgba(170, 177, 191, 1);
  border-right: 1.1em solid rgba(170, 177, 191, 1);
  border-bottom: 1.1em solid rgba(170, 177, 191, 1);
  border-left: 1.1em solid #ffffff;
  -webkit-transform: translateZ(0);
  -ms-transform: translateZ(0);
  transform: translateZ(0);
  -webkit-animation: load8 1.1s infinite linear;
  animation: load8 1.1s infinite linear;
}
@-webkit-keyframes load8 {
  0% {
    -webkit-transform: rotate(0deg);
    transform: rotate(0deg);
  }
  100% {
    -webkit-transform: rotate(360deg);
    transform: rotate(360deg);
  }
}
@keyframes load8 {
  0% {
    -webkit-transform: rotate(0deg);
    transform: rotate(0deg);
  }
  100% {
    -webkit-transform: rotate(360deg);
    transform: rotate(360deg);
  }
}
</style>
