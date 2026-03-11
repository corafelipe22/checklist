'use server';
/**
 * @fileOverview A Genkit flow that generates or expands on observation suggestions for a checklist item.
 *
 * - generateObservationSuggestions - A function that generates observation suggestions.
 * - GenerateObservationSuggestionsInput - The input type for the generateObservationSuggestions function.
 * - GenerateObservationSuggestionsOutput - The return type for the generateObservationSuggestions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateObservationSuggestionsInputSchema = z.object({
  item: z.string().describe('The checklist item that is marked as NOK (Not OK).'),
  currentObservation: z.string().optional().describe('Any existing observation text the user has already entered. The AI should expand on this if provided.'),
});
export type GenerateObservationSuggestionsInput = z.infer<typeof GenerateObservationSuggestionsInputSchema>;

const GenerateObservationSuggestionsOutputSchema = z.object({
  suggestedObservation: z.string().describe('The AI-generated suggestion or expanded observation detail for the item.'),
});
export type GenerateObservationSuggestionsOutput = z.infer<typeof GenerateObservationSuggestionsOutputSchema>;

export async function generateObservationSuggestions(input: GenerateObservationSuggestionsInput): Promise<GenerateObservationSuggestionsOutput> {
  return generateObservationSuggestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateObservationSuggestionsPrompt',
  input: {schema: GenerateObservationSuggestionsInputSchema},
  output: {schema: GenerateObservationSuggestionsOutputSchema},
  prompt: `You are an AI assistant that provides concise and helpful observation suggestions for vehicle inspection checklist items marked as 'NOK' (Not OK).

Given the following checklist item and an optional current observation, generate a suggested observation.

If a 'currentObservation' is provided, expand on it or provide more detail, considering common issues for the specified item in a vehicle context. If no 'currentObservation' is given, provide a brief, common observation for the item being 'NOK'.

Focus on common vehicle issues and provide practical, clear descriptions suitable for an inspection report.

Checklist Item: {{{item}}}
{{#if currentObservation}}
Current Observation: {{{currentObservation}}}
{{/if}}
Suggested Observation:`,
});

const generateObservationSuggestionsFlow = ai.defineFlow(
  {
    name: 'generateObservationSuggestionsFlow',
    inputSchema: GenerateObservationSuggestionsInputSchema,
    outputSchema: GenerateObservationSuggestionsOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    return output!;
  }
);
