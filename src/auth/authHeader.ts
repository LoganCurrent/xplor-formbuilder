export const getAuthHeader = (token?: string) => {
  const value = token || localStorage.getItem('access_token');

  return {
    Authorization: `Bearer ${value}`,
  };
};
