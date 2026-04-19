'use server';
/**
 * @fileOverview A Genkit flow for generating daily schedule suggestions for supervisors.
 *
 * - generateDailyScheduleSuggestion - A function that handles the daily schedule suggestion process.
 * - GenerateDailyScheduleSuggestionInput - The input type for the generateDailyScheduleSuggestion function.
 * - GenerateDailyScheduleSuggestionOutput - The return type for the generateDailyScheduleSuggestion function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const EmployeeSchema = z.object({
  id: z.string().describe('Unique identifier for the employee.'),
  name: z.string().describe('Full name of the employee.'),
  roles: z.array(z.string()).optional().describe('Optional list of roles or skills the employee possesses.')
});

const FixedPostSchema = z.object({
  name: z.string().describe('Name of the fixed post (job position).'),
  requiredRoles: z.array(z.string()).optional().describe('Optional list of roles required for this post.'),
  shiftStartTime: z.string().describe('Start time of the shift for this post (e.g., "08:00").'),
  shiftEndTime: z.string().describe('End time of the shift for this post (e.g., "17:00").')
});

const GeneratedAssignmentSchema = z.object({
  employeeId: z.string().describe('ID of the assigned employee.'),
  employeeName: z.string().describe('Name of the assigned employee.'),
  postName: z.string().describe('Name of the fixed post to which the employee is assigned.'),
  startTime: z.string().describe('Start time of the assigned shift (e.g., "08:00").'),
  endTime: z.string().describe('End time of the assigned shift (e.g., "17:00").'),
  notes: z.string().optional().describe('Any specific notes or considerations for this assignment.')
});

export const GenerateDailyScheduleSuggestionInputSchema = z.object({
  date: z.string().describe('The date for which the schedule is being generated, in YYYY-MM-DD format.'),
  availableEmployees: z.array(EmployeeSchema).describe('A list of employees available for scheduling.'),
  fixedPosts: z.array(FixedPostSchema).describe('A list of fixed job positions that need to be filled.'),
  schedulingRules: z.string().describe('A string describing any specific scheduling rules or constraints, e.g., "Max 8 hours per employee", "Employee A must be assigned to Post B", "Ensure a 1-hour lunch break for shifts longer than 6 hours."')
});
export type GenerateDailyScheduleSuggestionInput = z.infer<typeof GenerateDailyScheduleSuggestionInputSchema>;

export const GenerateDailyScheduleSuggestionOutputSchema = z.object({
  suggestedSchedule: z.array(GeneratedAssignmentSchema).describe('A list of suggested assignments for the day.'),
  summary: z.string().describe('A summary of the generated schedule, highlighting key assignments and any challenges or considerations.'),
  unassignedPosts: z.array(z.string()).describe('A list of names of fixed posts that could not be filled in the suggestion.'),
  unassignedEmployees: z.array(z.string()).describe('A list of names of available employees who could not be assigned a post in the suggestion.')
});
export type GenerateDailyScheduleSuggestionOutput = z.infer<typeof GenerateDailyScheduleSuggestionOutputSchema>;

// Exported wrapper function
export async function generateDailyScheduleSuggestion(
  input: GenerateDailyScheduleSuggestionInput
): Promise<GenerateDailyScheduleSuggestionOutput> {
  return generateDailyScheduleSuggestionFlow(input);
}

const generateDailyScheduleSuggestionPrompt = ai.definePrompt({
  name: 'generateDailyScheduleSuggestionPrompt',
  input: { schema: GenerateDailyScheduleSuggestionInputSchema },
  output: { schema: GenerateDailyScheduleSuggestionOutputSchema },
  prompt: `Você é um assistente de IA especialista em criação de escalas de trabalho. Sua tarefa é gerar uma sugestão de escala diária com base nos funcionários disponíveis, postos fixos e regras de agendamento fornecidas.\n\nData da Escala: {{{date}}}\n\nFuncionários Disponíveis:\n{{#each availableEmployees}}\n- Nome: {{this.name}}, ID: {{this.id}}{{#if this.roles}}, Funções: {{#each this.roles}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}{{/if}}\n{{/each}}\n\nPostos Fixos e Seus Turnos:\n{{#each fixedPosts}}\n- Posto: {{this.name}}, Início: {{this.shiftStartTime}}, Fim: {{this.shiftEndTime}}{{#if this.requiredRoles}}, Funções Necessárias: {{#each this.requiredRoles}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}{{/if}}\n{{/each}}\n\nRegras de Agendamento:\n{{{schedulingRules}}}\n\nPriorize preencher todos os postos fixos. Tente atribuir funcionários a postos que correspondam às suas funções, se especificado.\nPara cada funcionário atribuído, inclua o employeeId, employeeName, postName, startTime, endTime e, opcionalmente, notes.\nSeja preciso nos horários de início e fim.\n\nApós gerar a escala, forneça um resumo e liste quaisquer postos que não puderam ser preenchidos e funcionários que não puderam ser alocados.\nRetorne a sugestão de escala no formato JSON estrito, conforme o schema de saída.`
});

const generateDailyScheduleSuggestionFlow = ai.defineFlow(
  {
    name: 'generateDailyScheduleSuggestionFlow',
    inputSchema: GenerateDailyScheduleSuggestionInputSchema,
    outputSchema: GenerateDailyScheduleSuggestionOutputSchema
  },
  async (input) => {
    const {output} = await generateDailyScheduleSuggestionPrompt(input);
    if (!output) {
      throw new Error('Failed to generate daily schedule suggestion.');
    }
    return output;
  }
);
