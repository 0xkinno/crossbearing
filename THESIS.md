# Thesis

```
NAME:      Crossbearing
MOMENT:    Joel Mercado (fictional), third officer on a bulk carrier, 40 hours before arrival in
           Rotterdam, owner of the life-saving and fire-fighting appliance checks.
ACTION:    He photographs each label; Gemini Nano reads it on the phone at once with no signal;
           when signal returns Gemini in the cloud reads the same photo again; code fixes the date
           only where both agree and flags the rest; he looks again, replaces what is expired,
           photographs the spare, and sends the pre-arrival report to his superintendent.
DISCOVERY: a developer expects ONLY_ON_DEVICE to keep a request on the device. In a browser with no
           on-device model API, @firebase/ai 3.1.0 sends it to the cloud (FINDINGS.md Q10). And a
           slow link is not treated as a failed one (Q2).
PROOF:     wrong dates reaching the officer unflagged, one bearing against two, on real photos
           labelled before any model run, with both error directions. Not yet run.
```

**Guarantee, about the person:** Joel never acts on a date only one brain read. Every date in his report was read the same way by two models or confirmed by his own eyes. Enforced in `core/src/fix.ts`; asserted in `core/test/fix.test.ts`.

**What remains possible:** both models misread the same label the same way. The app says so, the fault switch shows it, and the evaluation counts it.

**What only the person can do:** frame the label, look again, replace the item, sign the report.

**Delete test:** without the device bearing nothing is read at sea; without the cloud bearing there are no disputes and no fix; without the code the date is a model's guess.

**Mechanisms (three):** two bearings per label; code fixes the date; the officer resolves disputes.
