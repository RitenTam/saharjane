import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Box } from "@/components/Bits";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/rights")({
  head: () => seo("Your labour rights", "Working hours, minimum wage and basic labour rights for workers in Nepal."),
  component: Rights,
});

const items = [
  ["Minimum wage", "The national minimum wage (from 2023) is Rs 17,300 per month including dearness allowance. No employer may pay you less."],
  ["Working hours", "Maximum 8 hours a day and 48 hours a week. You must get at least one day off every week."],
  ["Overtime", "Overtime is limited to 4 hours a day / 24 hours a week and must be paid at 1.5× your normal rate."],
  ["Rest breaks", "After 5 hours of continuous work you get a break of at least 30 minutes."],
  ["Written contract", "You have the right to a written employment contract stating wage, hours and duties."],
  ["Pay on time", "Wages must be paid at least once a month. Ask for a pay slip."],
  ["Social Security", "Employers must enrol you in the Social Security Fund (SSF)."],
  ["No recruitment fees", "Domestic job seekers should not pay a fee to get a job. Report anyone who asks."],
];

function Rights() {
  return (
    <AppShell>
      <PageHeader title="Your rights at work" sub="Based on the Labour Act 2017 (2074). For reference only — verify current figures." />
      <div className="grid gap-3 md:grid-cols-2">
        {items.map(([t, d]) => (
          <Box key={t}><h2 className="text-xl font-bold">{t}</h2><p className="mt-1 text-lg">{d}</p></Box>
        ))}
      </div>
      <div className="mt-6 rounded-lg bg-secondary p-5 text-secondary-foreground">
        <h2 className="font-display text-xl">Need help?</h2>
        <p className="mt-1">Contact the Department of Labour and Occupational Safety, or your nearest Labour Office.</p>
      </div>
    </AppShell>
  );
}
