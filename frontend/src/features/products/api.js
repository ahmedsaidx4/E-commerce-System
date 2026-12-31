import { api } from "../../lib/api";

export async function getProducts(params = {}) {
  const query = new URLSearchParams({ limit: "24", ...params });
  const response = await api.get(`/products?${query}`);
  return response.data;
}

export async function getProduct(id) {
  const response = await api.get(`/products/${id}`);
  return response.data.product;
}

export async function getCategories() {
  const response = await api.get("/categories?limit=100");
  return response.data.categories;
}
