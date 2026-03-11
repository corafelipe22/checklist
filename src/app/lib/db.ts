
/**
 * Este arquivo agora contém apenas as definições de tipos para a aplicação.
 * A lógica de acesso a dados foi movida para os componentes usando Firebase Hooks.
 */

export interface Base {
  id: string;
  name: string;
}

export interface Viatura {
  id: string;
  prefix: string;
  baseId: string;
}

export interface ChecklistItemDefinition {
  id: string;
  name: string;
  viaturaId: string; // Vínculo obrigatório com a viatura
  quantity?: string;  // Quantidade esperada do item (ex: "5", "1 kit")
}

export interface Checklist {
  id: string;
  dateTime: string;
  baseId: string;
  viaturaId: string;
  team: string;
  responsible: string;
}

export interface ChecklistResponse {
  id: string;
  checklistId: string;
  checklistItemDefinitionId: string;
  status: 'OK' | 'NOK';
  observation?: string;
  itemName?: string;
  quantity?: string; // Salvo no momento da vistoria para histórico fiel
}
