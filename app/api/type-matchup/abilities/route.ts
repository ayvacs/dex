import { fetchAbilitiesForTypes } from "../../../components/type-matchup/api";

export async function GET(request: Request)
{
    const typeParam = new URL(request.url).searchParams.get("types") ?? "";
    const typeNames = typeParam.split(",").filter(Boolean);

    if (
        typeNames.length < 1
     || typeNames.length > 2
     || new Set(typeNames).size !== typeNames.length
     || typeNames.some((name) => !/^[a-z]+(?:-[a-z]+)*$/.test(name))
    )
        return Response.json({ error: "Select one or two valid Pokémon types" }, { status: 400 });

    try
    {
        const abilities = await fetchAbilitiesForTypes(typeNames);
        return Response.json({ abilities });
    }
    catch (err)
    {
        console.error(err);
        return Response.json(
            { error: err instanceof Error ? err.message : "Failed to load abilities for these types" },
            { status: 500 }
        );
    }
}
