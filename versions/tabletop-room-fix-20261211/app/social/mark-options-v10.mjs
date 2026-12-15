// Configured public deck only. Never inspect another seat's assigned identity.
export function markOptions(room){const roles=[...new Set(room?.roles??[])];if(room?.kind==='cheese-thief'&&(room.preset?.count??room.seats?.length??0)>=5)roles.push('follower');return[...new Set(roles)];}
