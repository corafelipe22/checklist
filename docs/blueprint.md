# **App Name**: Viatura Check

## Core Features:

- Checklist Setup & Selection: Allow users to select a 'Base', a specific 'Viatura' (vehicle), input 'Equipe' (team) and 'Responsavel' (responsible person) to initiate a new inspection checklist. This data is recorded directly into the Google Sheets 'TABELA CHECKLIST'.
- Dynamic Item Inspection: Display a comprehensive list of inspection items retrieved from 'TABELA ITENS_CHECKLIST'. Users can efficiently mark each item as 'OK' or 'NOK'.
- Irregularity Reporting: Enable users to input detailed 'Observacao' (observation) notes when an item is marked 'NOK', providing critical context for issues found. These responses are stored in 'TABELA RESPOSTAS_CHECKLIST'.
- Checklist Submission & Sync: Upon completion, submit all collected data, including checklist details and item responses, directly to the relevant Google Sheets tables.
- Historical Inspection View: Provide a simple interface to view past completed checklists, allowing users to search or filter inspections by 'Base', 'Viatura', or date.
- Vehicle Health Monitor Tool: Analyze historical inspection data for a specific 'Viatura' to identify and present recurring 'NOK' statuses or frequent issues as a summary for maintenance insights.

## Style Guidelines:

- The primary color, #2952A3, is a deep, professional blue, chosen to convey reliability and efficiency, contrasting well with the light background for clear readability.
- The background color, #F0F2F4, is a very light, desaturated cool grey-blue, providing a clean and calm canvas for the application content.
- The accent color, #26BBDA, is a bright cyan that will be used for interactive elements like buttons and selected states, drawing user attention to key actions.
- Headline and body font: 'Inter' (sans-serif) for its neutral, modern, and objective appearance, ensuring optimal legibility across all content, especially in an operational context.
- Utilize simple, universally recognized line icons for navigation and actions, prioritizing clarity and quick comprehension over elaborate designs to streamline operational use.
- Implement a clean, mobile-first layout with clearly delineated sections for checklist inputs and item lists, ensuring a guided and efficient user flow during inspections. Use ample whitespace for reduced cognitive load.
- Subtle and functional animations, such as smooth transitions between steps or a gentle fade upon successful data submission, to provide positive user feedback without distracting from the task at hand.