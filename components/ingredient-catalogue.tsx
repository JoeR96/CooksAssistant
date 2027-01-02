"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Box, Button, ButtonBase, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, InputAdornment, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { AddShoppingCart, Clear, Search } from "@mui/icons-material";
import { sendJson } from "@/lib/api-client";
import type { CatalogueEntry } from "@/lib/db/queries";
import type { Ingredient } from "@/lib/db/types";
import { nameKey } from "@/lib/ingredients";
import { standardFigures } from "@/lib/ingredients/figures";
import { labelSchema } from "@/lib/nutrition";
import { AISLE_ORDER } from "@/lib/shopping/aisles";
import { useToast } from "./toast";

const usedIn = ({ recipes }: CatalogueEntry) => (recipes.length === 0 ? "Not in a recipe" : `In ${recipes.length} recipe${recipes.length === 1 ? "" : "s"}`);

/** Where the user keeps something, so that it isn't bought every time. It's in one place or the other. */
const PLACES = [
  { place: "pantry", label: "Pantry", described: "a pantry item" },
  { place: "freezer", label: "Freezer", described: "in the freezer" },
] as const;
type Place = (typeof PLACES)[number]["place"];
type Show = "all" | Place;

export function IngredientCatalogue({ initialEntries, initialShow }: { initialEntries: CatalogueEntry[]; initialShow: Show }) {
  const { addToast } = useToast();
  const [entries, setEntries] = useState(initialEntries);
  const [search, setSearch] = useState("");
  const [show, setShow] = useState<Show>(initialShow);
  const [editing, setEditing] = useState<CatalogueEntry | null>(null);

  useEffect(() => setEntries(initialEntries), [initialEntries]);

  const words = search.trim().toLowerCase();
  const shown = entries.filter((entry) =>
    (show === "all" || entry[show]) && (!words || [entry.name, ...entry.otherNames].some((name) => name.toLowerCase().includes(words))));
  const groups = AISLE_ORDER.map((aisle) => ({ aisle, entries: shown.filter((entry) => entry.aisle === aisle) })).filter((group) => group.entries.length > 0);

  const flip = async (entry: CatalogueEntry, place: Place) => {
    const kept = !entry[place];
    const change = (marks: Pick<CatalogueEntry, Place>) => setEntries((all) => all.map((one) => (one.id === entry.id ? { ...one, ...marks } : one)));
    change({ pantry: kept && place === "pantry", freezer: kept && place === "freezer" });
    try {
      await sendJson(`/api/ingredients/${entry.id}`, "PATCH", { [place]: kept });
    } catch {
      change({ pantry: entry.pantry, freezer: entry.freezer });
      addToast({ type: "error", title: `Couldn't save ${entry.name}. Check your connection.` });
    }
  };

  const buy = async (entry: CatalogueEntry) => {
    try {
      await sendJson("/api/shopping-list/items", "POST", { ingredientId: entry.id });
      addToast({ type: "success", title: `On the shopping list: ${entry.name}` });
    } catch {
      addToast({ type: "error", title: `Couldn't add ${entry.name}. Try again.` });
    }
  };

  const create = async () => {
    try {
      const entry = await sendJson<Ingredient>("/api/ingredients", "POST", { name: search.trim() });
      if (entries.some((one) => one.id === entry.id)) addToast({ type: "success", title: `You already have this as ${entry.name}` });
      else setEntries((all) => [...all, { ...entry, recipes: [] }].sort((a, b) => a.name.localeCompare(b.name)));
      setShow("all");
      setSearch(entry.name);
    } catch {
      addToast({ type: "error", title: "Couldn't add that. Try again." });
    }
  };

  return (
    <Container maxWidth="lg" sx={{ pt: 1, pb: 4 }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 1.5 }}>
        <TextField
          type="search"
          placeholder="Search or add an ingredient"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          sx={{ flex: { xs: "1 1 100%", sm: "1 1 260px" }, maxWidth: { md: 480 }, "& input::-webkit-search-cancel-button": { display: "none" } }}
          slotProps={{
            htmlInput: { "aria-label": "Search or add an ingredient", maxLength: 255 },
            input: {
              sx: { height: 48, borderRadius: "12px" },
              startAdornment: <InputAdornment position="start"><Search /></InputAdornment>,
              endAdornment: search && (
                <InputAdornment position="end"><IconButton aria-label="Clear search" onClick={() => setSearch("")}><Clear /></IconButton></InputAdornment>
              ),
            },
          }}
        />
        {[{ value: "all" as Show, label: `All ${entries.length}` }, ...PLACES.map(({ place, label }) => ({ value: place as Show, label: `${label} ${entries.filter((entry) => entry[place]).length}` }))].map(({ value, label }) => (
          <Chip
            key={value}
            label={label}
            onClick={() => setShow(value)}
            aria-pressed={show === value}
            variant={show === value ? "filled" : "outlined"}
            color={show === value ? "primary" : "default"}
            sx={{ height: 48, borderRadius: "24px", px: 0.5, fontSize: "0.9375rem", fontWeight: 500 }}
          />
        ))}
      </Box>
      <Typography color="text.secondary" sx={{ mb: 2.5, fontSize: "0.9375rem" }}>
        Tap Pantry on things you keep in, or Freezer on things you bought in bulk. Your shopping list leaves them out until you say you&rsquo;ve run out.
      </Typography>

      {words && !entries.some((entry) => [entry.name, ...entry.otherNames].some((name) => nameKey(name) === nameKey(search))) && (
        <Button variant="outlined" onClick={create} sx={{ mb: 2.5, minHeight: 44 }}>Add &ldquo;{search.trim()}&rdquo;</Button>
      )}
      {shown.length === 0 && !words && (
        <Typography>{show !== "all" ? `Nothing is marked as ${show === "pantry" ? "a pantry item" : "in the freezer"} yet.` : "Add a recipe and its ingredients show up here."}</Typography>
      )}

      <Box sx={{ columnCount: { xs: 1, md: 2 }, columnGap: 5 }}>
        {groups.map((group) => (
          <Box key={group.aisle} component="section" aria-label={group.aisle} sx={{ mb: 3 }}>
            <Typography component="h2" sx={{ mb: 0.5, breakAfter: "avoid", fontFamily: "var(--font-heading)", fontWeight: 700, fontSize: "1.125rem" }}>{group.aisle}</Typography>
            {group.entries.map((entry) => (
              <Box key={entry.id} sx={{ display: "flex", alignItems: "center", gap: 0.5, borderBottom: 1, borderColor: "divider", breakInside: "avoid" }}>
                <ButtonBase onClick={() => setEditing(entry)} aria-label={`Edit ${entry.name}`} sx={{ flex: 1, minWidth: 0, minHeight: 56, py: 0.75, display: "block", textAlign: "left" }}>
                  <Typography sx={{ overflowWrap: "anywhere" }}>{entry.name}</Typography>
                  <Typography sx={{ fontSize: "0.8125rem", color: "text.secondary" }}>{usedIn(entry)}</Typography>
                </ButtonBase>
                {PLACES.map(({ place, label, described }) => (
                  <ButtonBase
                    key={place}
                    aria-pressed={entry[place]}
                    aria-label={`${entry.name} is ${described}`}
                    onClick={() => flip(entry, place)}
                    sx={{ height: 44, px: 0.5, fontFamily: "inherit" }}
                  >
                    <Box component="span" sx={{ px: 1.25, py: 0.5, borderRadius: "16px", border: 1, borderColor: entry[place] ? "primary.main" : "divider", bgcolor: entry[place] ? "primary.main" : "transparent", color: entry[place] ? "primary.contrastText" : "text.secondary", fontSize: "0.8125rem", fontWeight: 600 }}>
                      {label}
                    </Box>
                  </ButtonBase>
                ))}
                <IconButton aria-label={`Add ${entry.name} to the shopping list`} onClick={() => buy(entry)} sx={{ width: 44, height: 44 }}><AddShoppingCart fontSize="small" /></IconButton>
              </Box>
            ))}
          </Box>
        ))}
      </Box>

      {editing && <EditIngredient key={editing.id} entry={editing} all={entries} onClose={() => setEditing(null)} />}
    </Container>
  );
}

const LABEL_FIELDS = [
  { field: "calories", label: "Calories (kcal)" },
  { field: "protein", label: "Protein (g)" },
  { field: "carbs", label: "Carbs (g)" },
  { field: "fat", label: "Fat (g)" },
] as const;

function EditIngredient({ entry, all, onClose }: { entry: CatalogueEntry; all: CatalogueEntry[]; onClose: () => void }) {
  const router = useRouter();
  const [name, setName] = useState(entry.name);
  const [aisle, setAisle] = useState(entry.aisle);
  const [label, setLabel] = useState(() => Object.fromEntries(["product", "scoop", ...LABEL_FIELDS.map(({ field }) => field)].map((field) => [field, entry.label?.[field as keyof typeof entry.label]?.toString() ?? ""])));
  const typical = standardFigures(entry.name);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const same = name.trim() ? all.find((one) => one.id !== entry.id && one.key === nameKey(name)) : undefined;

  const send = async (method: "PATCH" | "DELETE", body?: object) => {
    setSaving(true);
    try {
      await sendJson(`/api/ingredients/${entry.id}`, method, body);
      router.refresh();
      onClose();
    } catch {
      setError("Couldn't save that. Try again.");
      setSaving(false);
    }
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return setError("Add a name to save.");
    if (same) return send("PATCH", { name: same.name });
    const filled = Object.entries(label).filter(([, value]) => value.trim());
    const read = labelSchema.safeParse(Object.fromEntries(filled.map(([field, value]) => [field, field === "product" ? value : Number(value.replace(",", "."))])));
    if (filled.length > 0 && !read.success) return setError("Fill in all four figures for 100g, or clear them all to use typical ones.");
    send("PATCH", { name: name.trim(), aisle, label: filled.length > 0 ? read.data : null });
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="edit-ingredient" slotProps={{ paper: { component: "form", onSubmit: save, noValidate: true } as object }}>
      <DialogTitle id="edit-ingredient">Edit ingredient</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <TextField
            label="Name"
            value={name}
            onChange={(event) => { setName(event.target.value); setError(""); }}
            helperText={same ? `You already have ${same.name}. Saving makes them one ingredient in every recipe.` : "To join two ingredients, give this one the other's name"}
            slotProps={{ htmlInput: { maxLength: 255 } }}
          />
          {!same && (
            <TextField select label="Aisle" value={aisle} onChange={(event) => setAisle(event.target.value)}>
              {AISLE_ORDER.map((one) => <MenuItem key={one} value={one}>{one}</MenuItem>)}
            </TextField>
          )}
          {!same && (
            <Box>
              <Typography sx={{ fontWeight: 600 }}>Nutrition for 100g</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                {typical ? "Uses the typical figures shown. Copy the packet only if the brand matters, such as for protein powder." : "There are no typical figures for this, so copy them from the packet."}
              </Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.5 }}>
                {[...LABEL_FIELDS, { field: "product", label: "Product name" } as const, { field: "scoop", label: "One scoop (g)" } as const].map(({ field, label: text }) => (
                  <TextField
                    key={field}
                    label={text}
                    value={label[field]}
                    placeholder={(field === "product" ? undefined : field === "scoop" ? typical?.weights.scoop : typical?.[field])?.toString()}
                    onChange={(event) => { setLabel((current) => ({ ...current, [field]: event.target.value })); setError(""); }}
                    slotProps={{ inputLabel: { shrink: true }, htmlInput: field === "product" ? { maxLength: 100 } : { inputMode: "decimal", maxLength: 7 } }}
                  />
                ))}
              </Box>
            </Box>
          )}
          {entry.otherNames.length > 0 && <Typography variant="body2" color="text.secondary">Also written as {entry.otherNames.join(", ")}</Typography>}
          {entry.recipes.length > 0 && (
            <Box>
              <Typography sx={{ fontWeight: 600 }}>Used in</Typography>
              {entry.recipes.map((recipe) => (
                <Box key={recipe.id} component={Link} href={`/recipes/${recipe.id}`} sx={{ display: "flex", alignItems: "center", minHeight: 40, color: "text.primary" }}>{recipe.title}</Box>
              ))}
            </Box>
          )}
          {error && <Typography role="alert" color="error">{error}</Typography>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        {entry.recipes.length === 0 && <Button color="error" disabled={saving} onClick={() => send("DELETE")} sx={{ mr: "auto", minHeight: 44 }}>Delete</Button>}
        <Button onClick={onClose} sx={{ minHeight: 44 }}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={saving} sx={{ minHeight: 44 }}>{same ? `Join with ${same.name}` : "Save"}</Button>
      </DialogActions>
    </Dialog>
  );
}
