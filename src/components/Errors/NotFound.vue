<template>
  <div class="bb-container">
    <main class="bb-main">
      <div class="bb-row">
        <div class="bb-col" align="center">
          <div class="display-medium" style="margin-bottom: 2rem">
            We were unable to find this page...
          </div>
          <ApolloButton
            variant="subtle"
            @click.stop="$router.push('/calendar')"
          >
            Go to my Calendar
          </ApolloButton>
        </div>
      </div>
    </main>
  </div>
</template>
