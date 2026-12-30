"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Button, Stack } from "@mui/material";
import { isCourse } from "@/lib/courses";
import { Recipe } from "@/lib/db/types";
import { FilterBar } from "./filter-bar";
import { RecipeGrid } from "./recipe-grid";

interface RecipeDashboardProps {
  initialRecipes: Recipe[];
}

export function RecipeDashboard({ initialRecipes }: RecipeDashboardProps) {
  // A meal type, "main" or "side".
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  // null means no filter is on, so the server's own list is shown and stays fresh after an add or edit.
  const [matches, setMatches] = useState<Recipe[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const latest = useRef(0);

  const isFiltered = filter !== "all" || search !== "";

  const load = useCallback(async () => {
    const request = ++latest.current;
    setFailed(false);

    if (!isFiltered) {
      setMatches(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter !== "all") params.set(isCourse(filter) ? "course" : "mealType", filter);
      if (search) params.set("search", search);

      const response = await fetch(`/api/recipes?${params}`);
      if (!response.ok) throw new Error(`Recipe search returned ${response.status}`);
      const found: Recipe[] = await response.json();
      // A slower, older request must not replace newer results.
      if (request === latest.current) setMatches(found);
    } catch (error) {
      console.error("Error fetching recipes:", error);
      if (request === latest.current) setFailed(true);
    } finally {
      if (request === latest.current) setIsLoading(false);
    }
  }, [isFiltered, filter, search]);

  useEffect(() => {
    load();
  }, [load, initialRecipes]);

  return (
    <Stack spacing={3}>
      <FilterBar onFilterChange={setFilter} onSearchChange={setSearch} selected={filter} />

      {failed ? (
        <Alert severity="error" action={<Button color="inherit" onClick={load}>Try again</Button>}>
          Couldn&apos;t load your recipes.
        </Alert>
      ) : (
        <RecipeGrid recipes={matches ?? initialRecipes} isLoading={isLoading && !matches} isFiltered={isFiltered} />
      )}
    </Stack>
  );
}
