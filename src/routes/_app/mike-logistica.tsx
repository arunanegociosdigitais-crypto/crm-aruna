import {createFileRoute} from "@tanstack/react-router";
import {LogisticsPage} from "@/components/logistics/LogisticsPage";
export const Route=createFileRoute("/_app/mike-logistica")({validateSearch:(s:Record<string,unknown>)=>({section:typeof s.section==="string"?s.section:"overview"}),component:Page});
function Page(){const {section}=Route.useSearch();return <LogisticsPage mike={true} section={section}/>;}
