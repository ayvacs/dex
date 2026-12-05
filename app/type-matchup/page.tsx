// Type Matchup calculator page


import { Suspense } from "react";
import { TypeMatchup, TypeMatchupSkeleton } from "../components/type-matchup";

export default function TypeMatchupPage()
{
    return (
        <div id="main" className="w-full">
            <Suspense fallback={<TypeMatchupSkeleton />}>
                <TypeMatchup />
            </Suspense>
        </div>
    );
}
