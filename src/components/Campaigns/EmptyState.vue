<template>
  <div class="v2__card first-state">
    <div class="card-body">
      <div class="">
        <h1>Let {{ $store.getters.brandName }} think for you!</h1>
        <p>
          Start converting and retaining more customers with an auto-campaign.
        </p>
        <div class="learn-more">
          <a
            href="https://docs.brandbot.com/en/collections/2222413-auto-campaigns"
            target="_blank"
            class="btn btn-bb-learn-more"
          >
            <ApolloIcon icon="file-content-2" />
            Help Desk Articles
          </a>
        </div>
      </div>
      <div>
        <img
          src="https://assets.brandbot.com/public/empty-states/auto-campaigns.svg"
          alt="Auto Campaigns"
        />
      </div>
    </div>
  </div>
</template>
<style lang="scss" scoped>
.v2__card {
  min-height: 20rem;
}

.v2__card .card-body {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-left: 2rem;
  padding-right: 2rem;
}

.v2__card.first-state .card-body {
  padding: 5rem;
  padding-top: 3rem;
  padding-bottom: 3rem;
}

.v2__card.first-state .card-body img {
  flex-shrink: 0;
  flex-grow: 0;
  width: 30rem;
}

.v2__card h1 {
  font-size: 1.25rem;
  line-height: 1.75rem;
  color: #6923f4;
  margin-bottom: 1rem;
}

.v2__card p {
  max-width: 18.75rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: #8b9bac;
  margin-bottom: 1.5rem;
}

.v2__card .actions {
  display: flex;
  justify-content: flex-start;
  align-items: center;
}

.v2__card .actions .btn:first-child {
  margin-right: 1rem;
}

.v2__card .actions .btn-link {
  font-size: 0.75rem;
  line-height: 1rem;
  color: #1d364b;
}

.v2__card .learn-more {
  margin-top: 1.5rem;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1rem;
  color: #2e4457;
}

.v2__card .learn-more .btn {
  margin-top: 1rem;
  margin-right: 0.5rem;
}

.v2__card .learn-more .btn:last-child {
  margin-right: 0;
}
</style>
