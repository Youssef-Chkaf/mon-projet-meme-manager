/**
 * Représente la structure de base d'une réponse de l'API Directus
 * pour un seul élément.
 */
export interface DirectusSingleResponse<T> {
  data: T;
}