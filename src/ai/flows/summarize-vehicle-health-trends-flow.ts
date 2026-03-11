'use server';
/**
 * @fileOverview A Genkit flow that analyzes historical vehicle inspection data
 * to provide a summary of health status and recurring issues.
 *
 * - summarizeVehicleHealthTrends - A function that handles the vehicle health trend summarization process.
 * - SummarizeVehicleHealthTrendsInput - The input type for the summarizeVehicleHealthTrends function.
 * - SummarizeVehicleHealthTrendsOutput - The return type for the summarizeVehicleHealthTrends function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const NokIncidentSchema = z.object({
  checklistId: z.string().describe('ID of the checklist where this incident was recorded.'),
  date: z.string().describe('Date of the incident in YYYY-MM-DD format.'),
  item: z.string().describe('The inspection item that was marked as NOK (e.g., Pneus, Faróis).'),
  observation: z.string().optional().describe('Detailed observation for the NOK item.'),
});

const SummarizeVehicleHealthTrendsInputSchema = z.object({
  vehiclePrefix: z.string().describe('The prefix of the vehicle (e.g., UR07112) for which to summarize trends.'),
  nokIncidents: z.array(NokIncidentSchema).describe('A list of all "NOK" incidents recorded for this vehicle, including date, item, and observation.'),
});
export type SummarizeVehicleHealthTrendsInput = z.infer<typeof SummarizeVehicleHealthTrendsInputSchema>;

const SummarizeVehicleHealthTrendsOutputSchema = z.string().describe('An AI-generated summary of recurring issues and maintenance insights for the vehicle.');
export type SummarizeVehicleHealthTrendsOutput = z.infer<typeof SummarizeVehicleHealthTrendsOutputSchema>;

export async function summarizeVehicleHealthTrends(input: SummarizeVehicleHealthTrendsInput): Promise<SummarizeVehicleHealthTrendsOutput> {
  return summarizeVehicleHealthTrendsFlow(input);
}

const summarizeVehicleHealthTrendsPrompt = ai.definePrompt({
  name: 'summarizeVehicleHealthTrendsPrompt',
  input: { schema: SummarizeVehicleHealthTrendsInputSchema },
  output: { schema: SummarizeVehicleHealthTrendsOutputSchema },
  prompt: `You are an expert vehicle maintenance manager. Your task is to analyze the historical inspection data for vehicle "{{vehiclePrefix}}" and provide a concise summary of its health status, identifying recurring issues and suggesting maintenance insights.

Here is a list of "NOK" (Not OK) incidents recorded for the vehicle:
{{#if nokIncidents}}
{{#each nokIncidents}}
- Date: {{{date}}}, Item: {{{item}}}, Observation: "{{{observation}}}"
{{/each}}
{{else}}
No "NOK" incidents found in the provided history. The vehicle appears to be in good health.
{{/if}}

Based on this data, summarize the vehicle's health trends. Focus on:
1.  **Recurring Issues**: Are there any items that frequently appear as "NOK"?
2.  **Severity/Impact**: Are there any observations that suggest critical or escalating problems?
3.  **Maintenance Insights**: What are the key takeaways for prioritizing maintenance actions for this vehicle?

Provide a summary that is easy to understand for a fellow maintenance manager.`,
});

const summarizeVehicleHealthTrendsFlow = ai.defineFlow(
  {
    name: 'summarizeVehicleHealthTrendsFlow',
    inputSchema: SummarizeVehicleHealthTrendsInputSchema,
    outputSchema: SummarizeVehicleHealthTrendsOutputSchema,
  },
  async (input) => {
    const { output } = await summarizeVehicleHealthTrendsPrompt(input);
    return output!;
  },
);
