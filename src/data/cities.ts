import { CityData } from "../types";

export type { CityData };

export const STATE_NAMES: Record<string, string> = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
  DC: "District of Columbia",
  PR: "Puerto Rico",
};

export const STATE_TO_ABBR: Record<string, string> = Object.entries(STATE_NAMES).reduce(
  (acc, [abbr, name]) => {
    acc[name.toLowerCase()] = abbr;
    return acc;
  },
  {} as Record<string, string>
);

/**
 * Master Database of US Cities covering all 50 states, Washington D.C., and Puerto Rico.
 * Contains state capitals, primary metropolitan hubs, and major regional economic centers.
 */
export const CITIES: CityData[] = [
  // ==========================================
  // ⭐ CENTRAL US TIME ZONE (CT) - PREFERRED BASE REGIONS
  // Texas, Midwest & Plains Metros
  // ==========================================
  { name: "Austin", state: "TX", zipCode: "78701", lat: 30.2672, lng: -97.7431, population: 978908 },
  { name: "Dallas", state: "TX", zipCode: "75201", lat: 32.7767, lng: -96.7970, population: 1304379 },
  { name: "Houston", state: "TX", zipCode: "77001", lat: 29.7604, lng: -95.3698, population: 2302878 },
  { name: "San Antonio", state: "TX", zipCode: "78205", lat: 29.4241, lng: -98.4936, population: 1472909 },
  { name: "Fort Worth", state: "TX", zipCode: "76102", lat: 32.7555, lng: -97.3308, population: 956715 },
  { name: "El Paso", state: "TX", zipCode: "79901", lat: 31.7619, lng: -106.4850, population: 678815 },
  { name: "Arlington", state: "TX", zipCode: "76010", lat: 32.7357, lng: -97.1081, population: 394266 },
  { name: "Corpus Christi", state: "TX", zipCode: "78401", lat: 27.8006, lng: -97.3964, population: 317863 },
  { name: "Plano", state: "TX", zipCode: "75023", lat: 33.0198, lng: -96.6989, population: 285494 },
  { name: "Lubbock", state: "TX", zipCode: "79401", lat: 33.5779, lng: -101.8552, population: 257141 },
  { name: "Laredo", state: "TX", zipCode: "78040", lat: 27.5036, lng: -99.5076, population: 255205 },
  { name: "Irving", state: "TX", zipCode: "75038", lat: 32.8140, lng: -96.9489, population: 256684 },
  { name: "Garland", state: "TX", zipCode: "75040", lat: 32.9126, lng: -96.6389, population: 246018 },
  { name: "Frisco", state: "TX", zipCode: "75034", lat: 33.1507, lng: -96.8236, population: 219587 },
  { name: "McKinney", state: "TX", zipCode: "75069", lat: 33.1972, lng: -96.6398, population: 195308 },
  { name: "Amarillo", state: "TX", zipCode: "79101", lat: 35.2220, lng: -101.8313, population: 200393 },
  { name: "Grand Prairie", state: "TX", zipCode: "75050", lat: 32.7460, lng: -96.9978, population: 196100 },
  { name: "Brownsville", state: "TX", zipCode: "78520", lat: 25.9017, lng: -97.4975, population: 186738 },
  { name: "Killeen", state: "TX", zipCode: "76541", lat: 31.1171, lng: -97.7278, population: 156261 },
  { name: "Waco", state: "TX", zipCode: "76701", lat: 31.5493, lng: -97.1467, population: 139594 },
  { name: "Denton", state: "TX", zipCode: "76201", lat: 33.2148, lng: -97.1331, population: 148146 },
  { name: "Midland", state: "TX", zipCode: "79701", lat: 31.9973, lng: -102.0779, population: 132524 },
  { name: "Round Rock", state: "TX", zipCode: "78664", lat: 30.5083, lng: -97.6789, population: 126604 },
  { name: "Georgetown", state: "TX", zipCode: "78626", lat: 30.6382, lng: -97.6780, population: 86507 },
  { name: "San Marcos", state: "TX", zipCode: "78666", lat: 29.8833, lng: -97.9414, population: 67553 },
  { name: "New Braunfels", state: "TX", zipCode: "78130", lat: 29.7030, lng: -98.1245, population: 104707 },
  { name: "Abilene", state: "TX", zipCode: "79601", lat: 32.4487, lng: -99.7331, population: 125182 },
  { name: "College Station", state: "TX", zipCode: "77840", lat: 30.6280, lng: -96.3344, population: 120511 },
  { name: "Pearland", state: "TX", zipCode: "77581", lat: 29.5636, lng: -95.2860, population: 125828 },
  { name: "Sugar Land", state: "TX", zipCode: "77478", lat: 29.6197, lng: -95.6349, population: 111026 },
  { name: "Tyler", state: "TX", zipCode: "75701", lat: 32.3513, lng: -95.3011, population: 105995 },
  { name: "Beaumont", state: "TX", zipCode: "77701", lat: 30.0802, lng: -94.1266, population: 115282 },
  { name: "Odessa", state: "TX", zipCode: "79761", lat: 31.8457, lng: -102.3676, population: 114428 },
  { name: "Wichita Falls", state: "TX", zipCode: "76301", lat: 33.9137, lng: -98.4934, population: 102316 },
  { name: "Temple", state: "TX", zipCode: "76501", lat: 31.0982, lng: -97.3428, population: 82073 },

  // Illinois
  { name: "Chicago", state: "IL", zipCode: "60601", lat: 41.8781, lng: -87.6298, population: 2665039 },
  { name: "Aurora", state: "IL", zipCode: "60505", lat: 41.7606, lng: -88.3201, population: 180542 },
  { name: "Naperville", state: "IL", zipCode: "60540", lat: 41.7508, lng: -88.1535, population: 149540 },
  { name: "Joliet", state: "IL", zipCode: "60431", lat: 41.5250, lng: -88.0817, population: 150362 },
  { name: "Rockford", state: "IL", zipCode: "61101", lat: 42.2711, lng: -89.0940, population: 148655 },
  { name: "Springfield", state: "IL", zipCode: "62701", lat: 39.7817, lng: -89.6501, population: 114394 },
  { name: "Peoria", state: "IL", zipCode: "61602", lat: 40.6936, lng: -89.5890, population: 113150 },
  { name: "Champaign", state: "IL", zipCode: "61820", lat: 40.1164, lng: -88.2434, population: 88302 },
  { name: "Quincy", state: "IL", zipCode: "62301", lat: 39.9356, lng: -91.4099, population: 39463, additionalZips: ["62305"] },
  { name: "Quincy", state: "IL", zipCode: "62305", lat: 39.9356, lng: -91.4099, population: 39463, additionalZips: ["62301"] },

  // Missouri
  { name: "Kansas City", state: "MO", zipCode: "64106", lat: 39.0997, lng: -94.5786, population: 508090 },
  { name: "St. Louis", state: "MO", zipCode: "63101", lat: 38.6270, lng: -90.1994, population: 293767 },
  { name: "Springfield", state: "MO", zipCode: "65802", lat: 37.2090, lng: -93.2923, population: 169176 },
  { name: "Columbia", state: "MO", zipCode: "65201", lat: 38.9517, lng: -92.3341, population: 126254 },
  { name: "Independence", state: "MO", zipCode: "64050", lat: 39.0911, lng: -94.4155, population: 123011 },
  { name: "Jefferson City", state: "MO", zipCode: "65101", lat: 38.5767, lng: -92.1735, population: 43228 },

  // Minnesota
  { name: "Minneapolis", state: "MN", zipCode: "55401", lat: 44.9778, lng: -93.2650, population: 425096 },
  { name: "Saint Paul", state: "MN", zipCode: "55101", lat: 44.9537, lng: -93.0900, population: 307193 },
  { name: "Rochester", state: "MN", zipCode: "55901", lat: 44.0121, lng: -92.4802, population: 121395 },
  { name: "Bloomington", state: "MN", zipCode: "55420", lat: 44.8408, lng: -93.2983, population: 89987 },
  { name: "Duluth", state: "MN", zipCode: "55802", lat: 46.7867, lng: -92.1005, population: 86697 },

  // Tennessee
  { name: "Nashville", state: "TN", zipCode: "37201", lat: 36.1627, lng: -86.7816, population: 689447 },
  { name: "Memphis", state: "TN", zipCode: "38103", lat: 35.1495, lng: -90.0490, population: 621056 },
  { name: "Knoxville", state: "TN", zipCode: "37902", lat: 35.9606, lng: -83.9207, population: 190740 },
  { name: "Chattanooga", state: "TN", zipCode: "37402", lat: 35.0456, lng: -85.3097, population: 181099 },
  { name: "Clarksville", state: "TN", zipCode: "37040", lat: 36.5298, lng: -87.3595, population: 166722 },
  { name: "Murfreesboro", state: "TN", zipCode: "37130", lat: 35.8456, lng: -86.3903, population: 152769 },

  // Oklahoma
  { name: "Oklahoma City", state: "OK", zipCode: "73101", lat: 35.4676, lng: -97.5164, population: 694144 },
  { name: "Tulsa", state: "OK", zipCode: "74103", lat: 36.1540, lng: -95.9928, population: 411867 },
  { name: "Norman", state: "OK", zipCode: "73069", lat: 35.2226, lng: -97.4395, population: 128026 },
  { name: "Broken Arrow", state: "OK", zipCode: "74012", lat: 36.0526, lng: -95.7908, population: 113540 },
  { name: "Edmond", state: "OK", zipCode: "73003", lat: 35.6560, lng: -97.4774, population: 94428 },

  // Kansas
  { name: "Wichita", state: "KS", zipCode: "67202", lat: 37.6872, lng: -97.3301, population: 397532 },
  { name: "Overland Park", state: "KS", zipCode: "66212", lat: 38.9822, lng: -94.6708, population: 197238 },
  { name: "Topeka", state: "KS", zipCode: "66603", lat: 39.0558, lng: -95.6890, population: 126587 },
  { name: "Olathe", state: "KS", zipCode: "66061", lat: 38.8814, lng: -94.8191, population: 141290 },
  { name: "Lawrence", state: "KS", zipCode: "66044", lat: 38.9717, lng: -95.2353, population: 94934 },

  // Nebraska
  { name: "Omaha", state: "NE", zipCode: "68102", lat: 41.2565, lng: -95.9345, population: 485153 },
  { name: "Lincoln", state: "NE", zipCode: "68508", lat: 40.8136, lng: -96.7026, population: 291082 },
  { name: "Bellevue", state: "NE", zipCode: "68005", lat: 41.1370, lng: -95.8906, population: 64176 },
  { name: "Grand Island", state: "NE", zipCode: "68801", lat: 40.9264, lng: -98.3420, population: 53131 },

  // Wisconsin
  { name: "Milwaukee", state: "WI", zipCode: "53202", lat: 43.0389, lng: -87.9065, population: 563305 },
  { name: "Madison", state: "WI", zipCode: "53703", lat: 43.0731, lng: -89.4012, population: 269840 },
  { name: "Green Bay", state: "WI", zipCode: "54301", lat: 44.5192, lng: -88.0198, population: 107395 },
  { name: "Kenosha", state: "WI", zipCode: "53140", lat: 42.5847, lng: -87.8212, population: 99986 },
  { name: "Appleton", state: "WI", zipCode: "54911", lat: 44.2619, lng: -88.4154, population: 75644 },

  // Indiana
  { name: "Indianapolis", state: "IN", zipCode: "46204", lat: 39.7684, lng: -86.1581, population: 880621 },
  { name: "Fort Wayne", state: "IN", zipCode: "46802", lat: 41.0793, lng: -85.1394, population: 263886 },
  { name: "Evansville", state: "IN", zipCode: "47708", lat: 37.9716, lng: -87.5711, population: 117298 },
  { name: "South Bend", state: "IN", zipCode: "46601", lat: 41.6764, lng: -86.2520, population: 103453 },
  { name: "Carmel", state: "IN", zipCode: "46032", lat: 39.9784, lng: -86.1180, population: 99757 },

  // Louisiana
  { name: "New Orleans", state: "LA", zipCode: "70112", lat: 29.9511, lng: -90.0715, population: 383997 },
  { name: "Baton Rouge", state: "LA", zipCode: "70801", lat: 30.4515, lng: -91.1871, population: 227470 },
  { name: "Shreveport", state: "LA", zipCode: "71101", lat: 32.5252, lng: -93.7502, population: 187593 },
  { name: "Lafayette", state: "LA", zipCode: "70501", lat: 30.2241, lng: -92.0198, population: 121374 },
  { name: "Lake Charles", state: "LA", zipCode: "70601", lat: 30.2266, lng: -93.2174, population: 84872 },

  // Iowa
  { name: "Des Moines", state: "IA", zipCode: "50309", lat: 41.5868, lng: -93.6250, population: 214133 },
  { name: "Cedar Rapids", state: "IA", zipCode: "52401", lat: 41.9779, lng: -91.6656, population: 137710 },
  { name: "Davenport", state: "IA", zipCode: "52801", lat: 41.5236, lng: -90.5776, population: 101724 },
  { name: "Sioux City", state: "IA", zipCode: "51101", lat: 42.4999, lng: -96.4003, population: 85797 },
  { name: "Iowa City", state: "IA", zipCode: "52240", lat: 41.6611, lng: -91.5302, population: 74828 },

  // Arkansas
  { name: "Little Rock", state: "AR", zipCode: "72201", lat: 34.7465, lng: -92.2896, population: 202591 },
  { name: "Fayetteville", state: "AR", zipCode: "72701", lat: 36.0822, lng: -94.1719, population: 93949 },
  { name: "Fort Smith", state: "AR", zipCode: "72901", lat: 35.3859, lng: -94.3985, population: 89142 },
  { name: "Springdale", state: "AR", zipCode: "72764", lat: 36.1867, lng: -94.1288, population: 84161 },
  { name: "Jonesboro", state: "AR", zipCode: "72401", lat: 35.8423, lng: -90.7043, population: 78576 },
  { name: "Bentonville", state: "AR", zipCode: "72712", lat: 36.3729, lng: -94.2088, population: 54164 },

  // North Dakota
  { name: "Fargo", state: "ND", zipCode: "58102", lat: 46.8772, lng: -96.7898, population: 125990 },
  { name: "Bismarck", state: "ND", zipCode: "58501", lat: 46.8083, lng: -100.7837, population: 73622 },
  { name: "Grand Forks", state: "ND", zipCode: "58201", lat: 47.9253, lng: -97.0329, population: 59166 },
  { name: "Minot", state: "ND", zipCode: "58701", lat: 48.2330, lng: -101.2923, population: 48377 },

  // South Dakota
  { name: "Sioux Falls", state: "SD", zipCode: "57104", lat: 43.5460, lng: -96.7313, population: 192517 },
  { name: "Rapid City", state: "SD", zipCode: "57701", lat: 44.0805, lng: -103.2310, population: 74703 },
  { name: "Aberdeen", state: "SD", zipCode: "57401", lat: 45.4647, lng: -98.4865, population: 28495 },
  { name: "Pierre", state: "SD", zipCode: "57501", lat: 44.3683, lng: -100.3510, population: 14091 },

  // ==========================================
  // WESTERN US & PACIFIC (CA, WA, OR, NV, AZ, CO, UT, NM, ID, MT, WY, AK, HI)
  // ==========================================
  // California
  { name: "Los Angeles", state: "CA", zipCode: "90001", lat: 34.0522, lng: -118.2437, population: 3822238 },
  { name: "San Diego", state: "CA", zipCode: "92101", lat: 32.7157, lng: -117.1611, population: 1381162 },
  { name: "San Jose", state: "CA", zipCode: "95113", lat: 37.3382, lng: -121.8863, population: 971233 },
  { name: "San Francisco", state: "CA", zipCode: "94102", lat: 37.7749, lng: -122.4194, population: 808437 },
  { name: "Fresno", state: "CA", zipCode: "93721", lat: 36.7468, lng: -119.7726, population: 542107 },
  { name: "Sacramento", state: "CA", zipCode: "95814", lat: 38.5816, lng: -121.4944, population: 524943 },
  { name: "Long Beach", state: "CA", zipCode: "90802", lat: 33.7701, lng: -118.1937, population: 451307 },
  { name: "Oakland", state: "CA", zipCode: "94612", lat: 37.8044, lng: -122.2712, population: 433823 },
  { name: "Bakersfield", state: "CA", zipCode: "93301", lat: 35.3733, lng: -119.0187, population: 403455 },
  { name: "Anaheim", state: "CA", zipCode: "92801", lat: 33.8366, lng: -117.9143, population: 344461 },
  { name: "Riverside", state: "CA", zipCode: "92501", lat: 33.9806, lng: -117.3755, population: 314998 },
  { name: "Irvine", state: "CA", zipCode: "92606", lat: 33.6846, lng: -117.8265, population: 307670 },
  { name: "Stockton", state: "CA", zipCode: "95202", lat: 37.9577, lng: -121.2908, population: 320804 },
  { name: "Fremont", state: "CA", zipCode: "94536", lat: 37.5485, lng: -121.9886, population: 227514 },
  { name: "Beverly Hills", state: "CA", zipCode: "90210", lat: 34.0736, lng: -118.4004, population: 32701 },
  { name: "Pasadena", state: "CA", zipCode: "91101", lat: 34.1478, lng: -118.1445, population: 138699 },
  { name: "Santa Monica", state: "CA", zipCode: "90401", lat: 34.0195, lng: -118.4912, population: 93076 },
  { name: "Palo Alto", state: "CA", zipCode: "94301", lat: 37.4419, lng: -122.1430, population: 68572 },
  { name: "Sunnyvale", state: "CA", zipCode: "94086", lat: 37.3688, lng: -122.0363, population: 153095 },
  { name: "Santa Clara", state: "CA", zipCode: "95050", lat: 37.3541, lng: -121.9552, population: 127647 },
  { name: "Berkeley", state: "CA", zipCode: "94704", lat: 37.8716, lng: -122.2727, population: 124563 },
  { name: "Santa Barbara", state: "CA", zipCode: "93101", lat: 34.4208, lng: -119.6982, population: 88665 },

  // Washington
  { name: "Seattle", state: "WA", zipCode: "98101", lat: 47.6062, lng: -122.3321, population: 749256 },
  { name: "Spokane", state: "WA", zipCode: "99201", lat: 47.6588, lng: -117.4260, population: 228989 },
  { name: "Tacoma", state: "WA", zipCode: "98402", lat: 47.2529, lng: -122.4443, population: 219346 },
  { name: "Vancouver", state: "WA", zipCode: "98660", lat: 45.6387, lng: -122.6615, population: 190915 },
  { name: "Bellevue", state: "WA", zipCode: "98004", lat: 47.6101, lng: -122.2015, population: 151854 },
  { name: "Olympia", state: "WA", zipCode: "98501", lat: 47.0379, lng: -122.9007, population: 55605 },
  { name: "Redmond", state: "WA", zipCode: "98052", lat: 47.6740, lng: -122.1215, population: 73375 },
  { name: "Bellingham", state: "WA", zipCode: "98225", lat: 48.7519, lng: -122.4787, population: 91482 },

  // Oregon
  { name: "Portland", state: "OR", zipCode: "97201", lat: 45.5152, lng: -122.6784, population: 635067 },
  { name: "Salem", state: "OR", zipCode: "97301", lat: 44.9429, lng: -123.0351, population: 177723 },
  { name: "Eugene", state: "OR", zipCode: "97401", lat: 44.0521, lng: -123.0868, population: 176654 },
  { name: "Gresham", state: "OR", zipCode: "97030", lat: 45.4998, lng: -122.4312, population: 114247 },
  { name: "Hillsboro", state: "OR", zipCode: "97123", lat: 45.5229, lng: -122.9898, population: 106447 },
  { name: "Bend", state: "OR", zipCode: "97701", lat: 44.0582, lng: -121.3153, population: 99178 },
  { name: "Beaverton", state: "OR", zipCode: "97005", lat: 45.4871, lng: -122.8037, population: 97494 },

  // Nevada
  { name: "Las Vegas", state: "NV", zipCode: "89101", lat: 36.1699, lng: -115.1398, population: 656274 },
  { name: "Henderson", state: "NV", zipCode: "89015", lat: 36.0395, lng: -114.9817, population: 317610 },
  { name: "Reno", state: "NV", zipCode: "89501", lat: 39.5296, lng: -119.8138, population: 264165 },
  { name: "North Las Vegas", state: "NV", zipCode: "89030", lat: 36.1989, lng: -115.1175, population: 262527 },
  { name: "Carson City", state: "NV", zipCode: "89701", lat: 39.1638, lng: -119.7674, population: 58639 },
  { name: "Sparks", state: "NV", zipCode: "89431", lat: 39.5349, lng: -119.7527, population: 108445 },

  // Arizona
  { name: "Phoenix", state: "AZ", zipCode: "85001", lat: 33.4484, lng: -112.0740, population: 1644409 },
  { name: "Tucson", state: "AZ", zipCode: "85701", lat: 32.2226, lng: -110.9747, population: 542629 },
  { name: "Mesa", state: "AZ", zipCode: "85201", lat: 33.4152, lng: -111.8315, population: 504258 },
  { name: "Chandler", state: "AZ", zipCode: "85225", lat: 33.3062, lng: -111.8413, population: 275987 },
  { name: "Scottsdale", state: "AZ", zipCode: "85251", lat: 33.4942, lng: -111.9261, population: 241361 },
  { name: "Glendale", state: "AZ", zipCode: "85301", lat: 33.5387, lng: -112.1860, population: 248325 },
  { name: "Gilbert", state: "AZ", zipCode: "85234", lat: 33.3528, lng: -111.7890, population: 267918 },
  { name: "Tempe", state: "AZ", zipCode: "85281", lat: 33.4255, lng: -111.9400, population: 180587 },
  { name: "Peoria", state: "AZ", zipCode: "85345", lat: 33.5806, lng: -112.2374, population: 190985 },
  { name: "Flagstaff", state: "AZ", zipCode: "86001", lat: 35.1983, lng: -111.6513, population: 76831 },

  // Colorado
  { name: "Denver", state: "CO", zipCode: "80202", lat: 39.7392, lng: -104.9903, population: 713252 },
  { name: "Colorado Springs", state: "CO", zipCode: "80903", lat: 38.8339, lng: -104.8214, population: 478961 },
  { name: "Aurora", state: "CO", zipCode: "80012", lat: 39.7294, lng: -104.8319, population: 386261 },
  { name: "Fort Collins", state: "CO", zipCode: "80521", lat: 40.5853, lng: -105.0844, population: 169810 },
  { name: "Lakewood", state: "CO", zipCode: "80226", lat: 39.7047, lng: -105.0814, population: 155984 },
  { name: "Boulder", state: "CO", zipCode: "80302", lat: 40.0150, lng: -105.2705, population: 108250 },
  { name: "Pueblo", state: "CO", zipCode: "81003", lat: 38.2544, lng: -104.6091, population: 111876 },

  // Utah
  { name: "Salt Lake City", state: "UT", zipCode: "84101", lat: 40.7608, lng: -111.8910, population: 200133 },
  { name: "West Valley City", state: "UT", zipCode: "84119", lat: 40.6916, lng: -111.9602, population: 140230 },
  { name: "Provo", state: "UT", zipCode: "84601", lat: 40.2338, lng: -111.6585, population: 115162 },
  { name: "West Jordan", state: "UT", zipCode: "84088", lat: 40.6097, lng: -111.9391, population: 116961 },
  { name: "Orem", state: "UT", zipCode: "84057", lat: 40.2969, lng: -111.6946, population: 98129 },
  { name: "St. George", state: "UT", zipCode: "84770", lat: 37.0965, lng: -113.5684, population: 95342 },
  { name: "Ogden", state: "UT", zipCode: "84401", lat: 41.2230, lng: -111.9738, population: 87321 },

  // New Mexico
  { name: "Albuquerque", state: "NM", zipCode: "87101", lat: 35.0844, lng: -106.6504, population: 560545 },
  { name: "Las Cruces", state: "NM", zipCode: "88001", lat: 32.3199, lng: -106.7637, population: 111385 },
  { name: "Rio Rancho", state: "NM", zipCode: "87124", lat: 35.2328, lng: -106.6630, population: 104046 },
  { name: "Santa Fe", state: "NM", zipCode: "87501", lat: 35.6870, lng: -105.9378, population: 87505 },
  { name: "Roswell", state: "NM", zipCode: "88201", lat: 33.3943, lng: -104.5230, population: 48422 },

  // Idaho
  { name: "Boise", state: "ID", zipCode: "83702", lat: 43.6150, lng: -116.2023, population: 235684 },
  { name: "Meridian", state: "ID", zipCode: "83642", lat: 43.6121, lng: -116.3915, population: 117635 },
  { name: "Nampa", state: "ID", zipCode: "83651", lat: 43.5407, lng: -116.5635, population: 100200 },
  { name: "Idaho Falls", state: "ID", zipCode: "83402", lat: 43.4927, lng: -112.0401, population: 64818 },
  { name: "Pocatello", state: "ID", zipCode: "83201", lat: 42.8621, lng: -112.4506, population: 56320 },
  { name: "Coeur d'Alene", state: "ID", zipCode: "83814", lat: 47.6777, lng: -116.7805, population: 54659 },

  // Montana
  { name: "Billings", state: "MT", zipCode: "59101", lat: 45.7833, lng: -108.5007, population: 117116 },
  { name: "Missoula", state: "MT", zipCode: "59801", lat: 46.8721, lng: -113.9940, population: 73489 },
  { name: "Great Falls", state: "MT", zipCode: "59401", lat: 47.5053, lng: -111.3008, population: 60442 },
  { name: "Bozeman", state: "MT", zipCode: "59715", lat: 45.6770, lng: -111.0429, population: 53293 },
  { name: "Helena", state: "MT", zipCode: "59601", lat: 46.5958, lng: -112.0363, population: 32091 },

  // Wyoming
  { name: "Cheyenne", state: "WY", zipCode: "82001", lat: 41.1400, lng: -104.8202, population: 65132 },
  { name: "Casper", state: "WY", zipCode: "82601", lat: 42.8501, lng: -106.3252, population: 59038 },
  { name: "Laramie", state: "WY", zipCode: "82070", lat: 41.3114, lng: -105.5911, population: 31407 },
  { name: "Gillette", state: "WY", zipCode: "82716", lat: 44.2911, lng: -105.5022, population: 33403 },
  { name: "Jackson", state: "WY", zipCode: "83001", lat: 43.4799, lng: -110.7624, population: 10760 },

  // Alaska
  { name: "Anchorage", state: "AK", zipCode: "99501", lat: 61.2181, lng: -149.9003, population: 291247 },
  { name: "Fairbanks", state: "AK", zipCode: "99701", lat: 64.8378, lng: -147.7164, population: 32515 },
  { name: "Juneau", state: "AK", zipCode: "99801", lat: 58.3019, lng: -134.4197, population: 32255 },
  { name: "Sitka", state: "AK", zipCode: "99835", lat: 57.0531, lng: -135.3300, population: 8458 },
  { name: "Ketchikan", state: "AK", zipCode: "99901", lat: 55.3422, lng: -131.6461, population: 8192 },

  // Hawaii
  { name: "Honolulu", state: "HI", zipCode: "96813", lat: 21.3069, lng: -157.8583, population: 350964 },
  { name: "Pearl City", state: "HI", zipCode: "96782", lat: 21.3972, lng: -157.9733, population: 47698 },
  { name: "Hilo", state: "HI", zipCode: "96720", lat: 19.7297, lng: -155.0900, population: 44186 },
  { name: "Kailua", state: "HI", zipCode: "96734", lat: 21.4022, lng: -157.7394, population: 38635 },
  { name: "Kahului", state: "HI", zipCode: "96732", lat: 20.8893, lng: -156.4729, population: 28219 },

  // ==========================================
  // EASTERN & SOUTHEASTERN US (FL, GA, NC, SC, VA, DC, MD, PA, NY, MA, NJ, OH, MI, KY, AL, MS, WV, DE, CT, RI, NH, VT, ME, PR)
  // ==========================================
  // Florida
  { name: "Jacksonville", state: "FL", zipCode: "32202", lat: 30.3322, lng: -81.6557, population: 971319 },
  { name: "Miami", state: "FL", zipCode: "33101", lat: 25.7617, lng: -80.1918, population: 449514 },
  { name: "Tampa", state: "FL", zipCode: "33602", lat: 27.9506, lng: -82.4572, population: 398173 },
  { name: "Orlando", state: "FL", zipCode: "32801", lat: 28.5383, lng: -81.3792, population: 307573 },
  { name: "St. Petersburg", state: "FL", zipCode: "33701", lat: 27.7676, lng: -82.6403, population: 258308 },
  { name: "Hialeah", state: "FL", zipCode: "33010", lat: 25.8576, lng: -80.2781, population: 223109 },
  { name: "Port St. Lucie", state: "FL", zipCode: "34984", lat: 27.2730, lng: -80.3582, population: 204851 },
  { name: "Cape Coral", state: "FL", zipCode: "33904", lat: 26.5629, lng: -81.9495, population: 194016 },
  { name: "Tallahassee", state: "FL", zipCode: "32301", lat: 30.4383, lng: -84.2807, population: 196169 },
  { name: "Fort Lauderdale", state: "FL", zipCode: "33301", lat: 26.1224, lng: -80.1373, population: 182760 },
  { name: "Pembroke Pines", state: "FL", zipCode: "33024", lat: 26.0078, lng: -80.2963, population: 171178 },
  { name: "Gainesville", state: "FL", zipCode: "32601", lat: 29.6516, lng: -82.3248, population: 141085 },
  { name: "Sarasota", state: "FL", zipCode: "34236", lat: 27.3364, lng: -82.5307, population: 54842 },
  { name: "Pensacola", state: "FL", zipCode: "32501", lat: 30.4213, lng: -87.2169, population: 54312 },
  { name: "Key West", state: "FL", zipCode: "33040", lat: 24.5551, lng: -81.7800, population: 26444 },

  // Georgia
  { name: "Atlanta", state: "GA", zipCode: "30301", lat: 33.7490, lng: -84.3880, population: 498715 },
  { name: "Columbus", state: "GA", zipCode: "31901", lat: 32.4610, lng: -84.9877, population: 206922 },
  { name: "Augusta", state: "GA", zipCode: "30901", lat: 33.4735, lng: -82.0105, population: 202081 },
  { name: "Macon", state: "GA", zipCode: "31201", lat: 32.8407, lng: -83.6324, population: 157346 },
  { name: "Savannah", state: "GA", zipCode: "31401", lat: 32.0809, lng: -81.0912, population: 147780 },
  { name: "Athens", state: "GA", zipCode: "30601", lat: 33.9519, lng: -83.3576, population: 127315 },
  { name: "Sandy Springs", state: "GA", zipCode: "30328", lat: 33.9304, lng: -84.3733, population: 108080 },
  { name: "Roswell", state: "GA", zipCode: "30075", lat: 34.0232, lng: -84.3616, population: 92833 },
  { name: "Alpharetta", state: "GA", zipCode: "30009", lat: 34.0754, lng: -84.2941, population: 65818 },

  // North Carolina
  { name: "Charlotte", state: "NC", zipCode: "28202", lat: 35.2271, lng: -80.8431, population: 897720 },
  { name: "Raleigh", state: "NC", zipCode: "27601", lat: 35.7796, lng: -78.6382, population: 474708 },
  { name: "Greensboro", state: "NC", zipCode: "27401", lat: 36.0726, lng: -79.7920, population: 299035 },
  { name: "Durham", state: "NC", zipCode: "27701", lat: 35.9940, lng: -78.8986, population: 283506 },
  { name: "Winston-Salem", state: "NC", zipCode: "27101", lat: 36.0999, lng: -80.2442, population: 249545 },
  { name: "Fayetteville", state: "NC", zipCode: "28301", lat: 35.0527, lng: -78.8784, population: 208501 },
  { name: "Cary", state: "NC", zipCode: "27511", lat: 35.7915, lng: -78.7811, population: 174721 },
  { name: "Wilmington", state: "NC", zipCode: "28401", lat: 34.2257, lng: -77.9447, population: 115451 },
  { name: "Asheville", state: "NC", zipCode: "28801", lat: 35.5951, lng: -82.5515, population: 94589 },

  // South Carolina
  { name: "Charleston", state: "SC", zipCode: "29401", lat: 32.7765, lng: -79.9311, population: 150227 },
  { name: "Columbia", state: "SC", zipCode: "29201", lat: 34.0007, lng: -81.0348, population: 136639 },
  { name: "North Charleston", state: "SC", zipCode: "29405", lat: 32.8546, lng: -79.9748, population: 114852 },
  { name: "Mount Pleasant", state: "SC", zipCode: "29464", lat: 32.8323, lng: -79.8284, population: 90801 },
  { name: "Greenville", state: "SC", zipCode: "29601", lat: 34.8526, lng: -82.3940, population: 70720 },
  { name: "Myrtle Beach", state: "SC", zipCode: "29577", lat: 33.6891, lng: -78.8867, population: 35682 },

  // Virginia
  { name: "Virginia Beach", state: "VA", zipCode: "23451", lat: 36.8529, lng: -75.9780, population: 459470 },
  { name: "Chesapeake", state: "VA", zipCode: "23320", lat: 36.7682, lng: -76.2875, population: 249422 },
  { name: "Norfolk", state: "VA", zipCode: "23510", lat: 36.8508, lng: -76.2859, population: 238005 },
  { name: "Richmond", state: "VA", zipCode: "23219", lat: 37.5407, lng: -77.4360, population: 226610 },
  { name: "Newport News", state: "VA", zipCode: "23607", lat: 36.9786, lng: -76.4280, population: 186247 },
  { name: "Alexandria", state: "VA", zipCode: "22314", lat: 38.8048, lng: -77.0469, population: 159467 },
  { name: "Roanoke", state: "VA", zipCode: "24011", lat: 37.2707, lng: -79.9414, population: 100011 },
  { name: "Arlington", state: "VA", zipCode: "22201", lat: 38.8816, lng: -77.0910, population: 238643 },

  // District of Columbia
  { name: "Washington", state: "DC", zipCode: "20001", lat: 38.9072, lng: -77.0369, population: 678972 },

  // Maryland
  { name: "Baltimore", state: "MD", zipCode: "21201", lat: 39.2904, lng: -76.6122, population: 569931 },
  { name: "Frederick", state: "MD", zipCode: "21701", lat: 39.4143, lng: -77.4105, population: 78171 },
  { name: "Rockville", state: "MD", zipCode: "20850", lat: 39.0840, lng: -77.1528, population: 67111 },
  { name: "Gaithersburg", state: "MD", zipCode: "20877", lat: 39.1434, lng: -77.2014, population: 69657 },
  { name: "Annapolis", state: "MD", zipCode: "21401", lat: 38.9784, lng: -76.4922, population: 40812 },
  { name: "Bethesda", state: "MD", zipCode: "20814", lat: 38.9847, lng: -77.0947, population: 68056 },
  { name: "Silver Spring", state: "MD", zipCode: "20910", lat: 38.9907, lng: -77.0261, population: 81015 },

  // Pennsylvania
  { name: "Philadelphia", state: "PA", zipCode: "19102", lat: 39.9526, lng: -75.1652, population: 1567258 },
  { name: "Pittsburgh", state: "PA", zipCode: "15222", lat: 40.4406, lng: -79.9959, population: 300431 },
  { name: "Allentown", state: "PA", zipCode: "18101", lat: 40.6084, lng: -75.4902, population: 125845 },
  { name: "Reading", state: "PA", zipCode: "19601", lat: 40.3356, lng: -75.9269, population: 95112 },
  { name: "Erie", state: "PA", zipCode: "16501", lat: 42.1292, lng: -80.0851, population: 94831 },
  { name: "Scranton", state: "PA", zipCode: "18503", lat: 41.4090, lng: -75.6624, population: 76328 },
  { name: "Harrisburg", state: "PA", zipCode: "17101", lat: 40.2732, lng: -76.8867, population: 50099 },
  { name: "Lancaster", state: "PA", zipCode: "17602", lat: 40.0379, lng: -76.3055, population: 58039 },

  // New York
  { name: "New York", state: "NY", zipCode: "10001", lat: 40.7128, lng: -74.0060, population: 8336817 },
  { name: "Buffalo", state: "NY", zipCode: "14202", lat: 42.8864, lng: -78.8784, population: 278349 },
  { name: "Rochester", state: "NY", zipCode: "14614", lat: 43.1566, lng: -77.6088, population: 211328 },
  { name: "Yonkers", state: "NY", zipCode: "10701", lat: 40.9312, lng: -73.8987, population: 211569 },
  { name: "Syracuse", state: "NY", zipCode: "13202", lat: 43.0481, lng: -76.1474, population: 148620 },
  { name: "Albany", state: "NY", zipCode: "12207", lat: 42.6526, lng: -73.7562, population: 99224 },
  { name: "White Plains", state: "NY", zipCode: "10601", lat: 41.0340, lng: -73.7629, population: 59559 },
  { name: "Ithaca", state: "NY", zipCode: "14850", lat: 42.4440, lng: -76.5019, population: 32108 },

  // Massachusetts
  { name: "Boston", state: "MA", zipCode: "02108", lat: 42.3601, lng: -71.0589, population: 650706 },
  { name: "Worcester", state: "MA", zipCode: "01608", lat: 42.2626, lng: -71.8023, population: 206518 },
  { name: "Springfield", state: "MA", zipCode: "01103", lat: 42.1015, lng: -72.5898, population: 155929 },
  { name: "Cambridge", state: "MA", zipCode: "02138", lat: 42.3736, lng: -71.1097, population: 118403 },
  { name: "Lowell", state: "MA", zipCode: "01852", lat: 42.6334, lng: -71.3162, population: 115554 },
  { name: "Brockton", state: "MA", zipCode: "02301", lat: 42.0834, lng: -71.0184, population: 105677 },
  { name: "Quincy", state: "MA", zipCode: "02169", lat: 42.2529, lng: -71.0023, population: 101636 },
  { name: "Newton", state: "MA", zipCode: "02458", lat: 42.3370, lng: -71.2092, population: 88923 },

  // New Jersey
  { name: "Newark", state: "NJ", zipCode: "07102", lat: 40.7357, lng: -74.1724, population: 311549 },
  { name: "Jersey City", state: "NJ", zipCode: "07302", lat: 40.7178, lng: -74.0431, population: 292449 },
  { name: "Paterson", state: "NJ", zipCode: "07505", lat: 40.9168, lng: -74.1718, population: 159732 },
  { name: "Elizabeth", state: "NJ", zipCode: "07201", lat: 40.6640, lng: -74.2107, population: 137283 },
  { name: "Trenton", state: "NJ", zipCode: "08608", lat: 40.2171, lng: -74.7429, population: 90871 },
  { name: "Hoboken", state: "NJ", zipCode: "07030", lat: 40.7440, lng: -74.0324, population: 60419 },
  { name: "Atlantic City", state: "NJ", zipCode: "08401", lat: 39.3643, lng: -74.4229, population: 38497 },
  { name: "Princeton", state: "NJ", zipCode: "08540", lat: 40.3573, lng: -74.6672, population: 31131 },

  // Ohio
  { name: "Columbus", state: "OH", zipCode: "43215", lat: 39.9612, lng: -82.9988, population: 905748 },
  { name: "Cleveland", state: "OH", zipCode: "44114", lat: 41.4993, lng: -81.6944, population: 367991 },
  { name: "Cincinnati", state: "OH", zipCode: "45202", lat: 39.1031, lng: -84.5120, population: 309317 },
  { name: "Toledo", state: "OH", zipCode: "43604", lat: 41.6528, lng: -83.5379, population: 270871 },
  { name: "Akron", state: "OH", zipCode: "44308", lat: 41.0814, lng: -81.5190, population: 190469 },
  { name: "Dayton", state: "OH", zipCode: "45402", lat: 39.7589, lng: -84.1916, population: 137644 },
  { name: "Canton", state: "OH", zipCode: "44702", lat: 40.7989, lng: -81.3784, population: 70872 },

  // Michigan
  { name: "Detroit", state: "MI", zipCode: "48226", lat: 42.3314, lng: -83.0458, population: 620376 },
  { name: "Grand Rapids", state: "MI", zipCode: "49503", lat: 42.9634, lng: -85.6681, population: 198917 },
  { name: "Warren", state: "MI", zipCode: "48092", lat: 42.4930, lng: -83.0330, population: 139387 },
  { name: "Sterling Heights", state: "MI", zipCode: "48310", lat: 42.5803, lng: -83.0302, population: 134346 },
  { name: "Ann Arbor", state: "MI", zipCode: "48104", lat: 42.2808, lng: -83.7430, population: 123851 },
  { name: "Lansing", state: "MI", zipCode: "48933", lat: 42.7325, lng: -84.5555, population: 112644 },
  { name: "Dearborn", state: "MI", zipCode: "48126", lat: 42.3223, lng: -83.1763, population: 109976 },

  // Kentucky
  { name: "Louisville", state: "KY", zipCode: "40202", lat: 38.2527, lng: -85.7585, population: 624444 },
  { name: "Lexington", state: "KY", zipCode: "40507", lat: 38.0406, lng: -84.5037, population: 322570 },
  { name: "Bowling Green", state: "KY", zipCode: "42101", lat: 36.9685, lng: -86.4808, population: 72294 },
  { name: "Owensboro", state: "KY", zipCode: "42301", lat: 37.7719, lng: -87.1112, population: 60183 },
  { name: "Frankfort", state: "KY", zipCode: "40601", lat: 38.2009, lng: -84.8733, population: 28607 },

  // Alabama
  { name: "Birmingham", state: "AL", zipCode: "35203", lat: 33.5186, lng: -86.8104, population: 197575 },
  { name: "Huntsville", state: "AL", zipCode: "35801", lat: 34.7304, lng: -86.5861, population: 215006 },
  { name: "Montgomery", state: "AL", zipCode: "36104", lat: 32.3792, lng: -86.3077, population: 200603 },
  { name: "Mobile", state: "AL", zipCode: "36602", lat: 30.6954, lng: -88.0399, population: 187041 },
  { name: "Tuscaloosa", state: "AL", zipCode: "35401", lat: 33.2098, lng: -87.5692, population: 99600 },
  { name: "Auburn", state: "AL", zipCode: "36830", lat: 32.6099, lng: -85.4808, population: 76143 },

  // Mississippi
  { name: "Jackson", state: "MS", zipCode: "39201", lat: 32.2988, lng: -90.1848, population: 153701 },
  { name: "Gulfport", state: "MS", zipCode: "39501", lat: 30.3674, lng: -89.0928, population: 72926 },
  { name: "Southaven", state: "MS", zipCode: "38671", lat: 34.9919, lng: -90.0023, population: 54648 },
  { name: "Biloxi", state: "MS", zipCode: "39530", lat: 30.3960, lng: -88.8853, population: 49449 },
  { name: "Hattiesburg", state: "MS", zipCode: "39401", lat: 31.3271, lng: -89.2903, population: 48730 },

  // West Virginia
  { name: "Charleston", state: "WV", zipCode: "25301", lat: 38.3498, lng: -81.6326, population: 48864 },
  { name: "Huntington", state: "WV", zipCode: "25701", lat: 38.4192, lng: -82.4452, population: 46842 },
  { name: "Morgantown", state: "WV", zipCode: "26501", lat: 39.6295, lng: -79.9559, population: 30347 },
  { name: "Parkersburg", state: "WV", zipCode: "26101", lat: 39.2667, lng: -81.5615, population: 29738 },
  { name: "Wheeling", state: "WV", zipCode: "26003", lat: 40.0640, lng: -80.7209, population: 27052 },

  // Delaware
  { name: "Wilmington", state: "DE", zipCode: "19801", lat: 39.7447, lng: -75.5484, population: 70898 },
  { name: "Dover", state: "DE", zipCode: "19901", lat: 39.1582, lng: -75.5244, population: 39403 },
  { name: "Newark", state: "DE", zipCode: "19711", lat: 39.6837, lng: -75.7497, population: 30601 },
  { name: "Middletown", state: "DE", zipCode: "19709", lat: 39.4496, lng: -75.7163, population: 23192 },
  { name: "Rehoboth Beach", state: "DE", zipCode: "19971", lat: 38.7209, lng: -75.0760, population: 1588 },

  // Connecticut
  { name: "Bridgeport", state: "CT", zipCode: "06604", lat: 41.1792, lng: -73.1894, population: 148654 },
  { name: "Stamford", state: "CT", zipCode: "06901", lat: 41.0534, lng: -73.5387, population: 135470 },
  { name: "New Haven", state: "CT", zipCode: "06510", lat: 41.3083, lng: -72.9279, population: 134023 },
  { name: "Hartford", state: "CT", zipCode: "06103", lat: 41.7658, lng: -72.6734, population: 121054 },
  { name: "Waterbury", state: "CT", zipCode: "06702", lat: 41.5582, lng: -73.0515, population: 114403 },
  { name: "Norwalk", state: "CT", zipCode: "06850", lat: 41.1177, lng: -73.4079, population: 91184 },
  { name: "Greenwich", state: "CT", zipCode: "06830", lat: 41.0262, lng: -73.6282, population: 63518 },

  // Rhode Island
  { name: "Providence", state: "RI", zipCode: "02903", lat: 41.8240, lng: -71.4128, population: 190934 },
  { name: "Warwick", state: "RI", zipCode: "02886", lat: 41.7001, lng: -71.4162, population: 82823 },
  { name: "Cranston", state: "RI", zipCode: "02910", lat: 41.7798, lng: -71.4373, population: 82934 },
  { name: "Pawtucket", state: "RI", zipCode: "02860", lat: 41.8787, lng: -71.3826, population: 75604 },
  { name: "Newport", state: "RI", zipCode: "02840", lat: 41.4901, lng: -71.3128, population: 25163 },

  // New Hampshire
  { name: "Manchester", state: "NH", zipCode: "03101", lat: 42.9956, lng: -71.4548, population: 115644 },
  { name: "Nashua", state: "NH", zipCode: "03060", lat: 42.7654, lng: -71.4676, population: 91322 },
  { name: "Concord", state: "NH", zipCode: "03301", lat: 43.2081, lng: -71.5376, population: 43976 },
  { name: "Derry", state: "NH", zipCode: "03038", lat: 42.8806, lng: -71.3273, population: 34317 },
  { name: "Dover", state: "NH", zipCode: "03820", lat: 43.1979, lng: -70.8737, population: 32741 },
  { name: "Portsmouth", state: "NH", zipCode: "03801", lat: 43.0718, lng: -70.7626, population: 21956 },

  // Vermont
  { name: "Burlington", state: "VT", zipCode: "05401", lat: 44.4759, lng: -73.2121, population: 44743 },
  { name: "South Burlington", state: "VT", zipCode: "05403", lat: 44.4670, lng: -73.1710, population: 20292 },
  { name: "Rutland", state: "VT", zipCode: "05701", lat: 43.6106, lng: -72.9726, population: 15807 },
  { name: "Montpelier", state: "VT", zipCode: "05602", lat: 44.2601, lng: -72.5754, population: 8074 },
  { name: "Barre", state: "VT", zipCode: "05641", lat: 44.1970, lng: -72.5020, population: 8491 },

  // Maine
  { name: "Portland", state: "ME", zipCode: "04101", lat: 43.6591, lng: -70.2568, population: 68408 },
  { name: "Lewiston", state: "ME", zipCode: "04240", lat: 44.1004, lng: -70.2148, population: 37121 },
  { name: "Bangor", state: "ME", zipCode: "04401", lat: 44.8016, lng: -68.7712, population: 31753 },
  { name: "South Portland", state: "ME", zipCode: "04106", lat: 43.6415, lng: -70.2409, population: 26498 },
  { name: "Augusta", state: "ME", zipCode: "04330", lat: 44.3106, lng: -69.7795, population: 18899 },

  // Puerto Rico
  { name: "San Juan", state: "PR", zipCode: "00901", lat: 18.4655, lng: -66.1057, population: 342259 },
  { name: "Bayamon", state: "PR", zipCode: "00959", lat: 18.3985, lng: -66.1557, population: 185187 },
  { name: "Carolina", state: "PR", zipCode: "00979", lat: 18.3808, lng: -65.9574, population: 154815 },
  { name: "Ponce", state: "PR", zipCode: "00716", lat: 18.0111, lng: -66.6141, population: 137491 },
  { name: "Caguas", state: "PR", zipCode: "00725", lat: 18.2341, lng: -66.0485, population: 127244 },
  { name: "Mayaguez", state: "PR", zipCode: "00680", lat: 18.2013, lng: -67.1453, population: 73077 },
];

/**
 * Returns all cities sorted by population (descending from largest to smallest by default)
 */
export function getCitiesSortedByPopulation(direction: "desc" | "asc" = "desc"): CityData[] {
  return [...CITIES].sort((a, b) => {
    const popA = a.population || 0;
    const popB = b.population || 0;
    return direction === "desc" ? popB - popA : popA - popB;
  });
}

const distanceCache = new Map<string, number>();

/**
 * Calculate distance in miles between two latitude/longitude coordinates using the Haversine formula
 */
export function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const key = `${lat1},${lon1},${lat2},${lon2}`;
  const cached = distanceCache.get(key);
  if (cached !== undefined) return cached;

  const R = 3958.8; // Radius of the Earth in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = Math.round(R * c * 10) / 10; // Round to 1 decimal place
  distanceCache.set(key, distance);
  return distance;
}

/**
 * Find a city by name, "City, State", "City State", or ZIP code (case-insensitive)
 */
export function findCity(nameOrZip: string): CityData | null {
  const query = nameOrZip.trim().toLowerCase();
  if (!query) return null;

  // 1. Direct ZIP match (primary zip or additional zip like 62301 or 62305)
  const zipMatch = CITIES.find((c) => c.zipCode === query || c.additionalZips?.includes(query));
  if (zipMatch) return zipMatch;

  // 2. "City, State" match (e.g. "Quincy, IL", "Austin, TX", "Quincy, Illinois", "Portland, ME")
  const commaParts = query.split(",").map((s) => s.trim());
  if (commaParts.length === 2) {
    const cityName = commaParts[0];
    const stateInput = commaParts[1];
    const stateAbbr = (STATE_TO_ABBR[stateInput] || stateInput).toUpperCase();
    const cityStateMatch = CITIES.find(
      (c) => c.name.toLowerCase() === cityName && c.state.toUpperCase() === stateAbbr
    );
    if (cityStateMatch) return cityStateMatch;
  }

  // 3. "City State" without comma (e.g. "Quincy IL", "Austin TX", "Portland Oregon")
  const words = query.split(/\s+/);
  if (words.length >= 2) {
    const possibleState = words[words.length - 1];
    const possibleCity = words.slice(0, words.length - 1).join(" ");
    const stateAbbr = (STATE_TO_ABBR[possibleState] || possibleState).toUpperCase();
    const match = CITIES.find(
      (c) => c.name.toLowerCase() === possibleCity && c.state.toUpperCase() === stateAbbr
    );
    if (match) return match;
  }

  // 4. Direct exact name match (e.g. "Quincy", "Austin", "Chicago")
  const exactNameMatches = CITIES.filter((c) => c.name.toLowerCase() === query);
  if (exactNameMatches.length === 1) return exactNameMatches[0];
  if (exactNameMatches.length > 1) {
    // If ambiguous (e.g. Quincy IL vs Quincy MA), prefer Central Time (IL, TX, MO, etc.)
    const ctMatch = exactNameMatches.find((c) => ["IL", "TX", "MO", "TN", "OK", "KS", "WI"].includes(c.state));
    if (ctMatch) return ctMatch;
    return exactNameMatches.sort((a, b) => (b.population || 0) - (a.population || 0))[0];
  }

  // 5. Starts-with city name match (prefer Central Time / larger population)
  const startsWithMatches = CITIES.filter((c) => c.name.toLowerCase().startsWith(query));
  if (startsWithMatches.length > 0) {
    const ctMatch = startsWithMatches.find((c) => ["IL", "TX", "MO", "TN", "OK", "KS", "WI"].includes(c.state));
    if (ctMatch) return ctMatch;
    return startsWithMatches.sort((a, b) => (b.population || 0) - (a.population || 0))[0];
  }

  // 6. Substring match
  const subMatches = CITIES.filter((c) => c.name.toLowerCase().includes(query));
  if (subMatches.length > 0) {
    const ctMatch = subMatches.find((c) => ["IL", "TX", "MO", "TN", "OK", "KS", "WI"].includes(c.state));
    if (ctMatch) return ctMatch;
    return subMatches.sort((a, b) => (b.population || 0) - (a.population || 0))[0];
  }

  return null;
}

/**
 * Search cities & ZIP codes by partial input with intelligent relevance & population ranking
 */
export function searchCitiesAndZips(query: string, maxResults: number = 15): CityData[] {
  const q = query.trim().toLowerCase();
  if (!q) return CITIES.slice(0, maxResults);

  // Check if query directly references a full state name or state abbreviation
  const resolvedStateAbbr = (STATE_TO_ABBR[q] || (q.length === 2 ? q.toUpperCase() : null));

  // Clean comma or punctuation for tokenization
  const cleaned = q.replace(/,/g, " ").replace(/\s+/g, " ").trim();
  const tokens = cleaned.split(" ").filter(Boolean);

  const scored: { city: CityData; score: number }[] = [];

  for (const city of CITIES) {
    const nameLower = city.name.toLowerCase();
    const stateLower = city.state.toLowerCase();
    const stateFull = (STATE_NAMES[city.state] || "").toLowerCase();
    const zip = city.zipCode;
    const additionalZips = city.additionalZips || [];
    const pop = city.population || 100000;
    const isCentralTime = ["IL", "TX", "MO", "TN", "OK", "KS", "WI"].includes(city.state);
    const popBonus = Math.min(150, Math.log10(pop) * 20) + (isCentralTime ? 40 : 0);

    let score = 0;

    // Direct ZIP matches (primary or additional like 62301 or 62305)
    if (zip === q || additionalZips.includes(q)) {
      score += 1200;
    } else if (zip.startsWith(q) || additionalZips.some((z) => z.startsWith(q))) {
      score += 800 + (10 - zip.length + q.length) * 10;
    }

    // Exact city name
    if (nameLower === q) {
      score += 950;
      if (isCentralTime) score += 50;
    } else if (nameLower.startsWith(q)) {
      score += 700;
      if (isCentralTime) score += 30;
    } else if (nameLower.includes(q)) {
      score += 450;
    }

    // State name or abbreviation match
    if (resolvedStateAbbr && city.state.toUpperCase() === resolvedStateAbbr) {
      score += 350;
    } else if (stateFull.includes(q)) {
      score += 250;
    }

    // Multi-token match (e.g., "Quincy IL", "Quincy 62301", "Austin TX")
    if (tokens.length > 1) {
      const allTokensMatch = tokens.every(
        (t) =>
          nameLower.includes(t) ||
          stateLower === t ||
          stateFull.includes(t) ||
          zip.includes(t) ||
          additionalZips.some((z) => z.includes(t))
      );
      if (allTokensMatch) {
        score += 850;
        const lastToken = tokens[tokens.length - 1];
        if (stateLower === lastToken || (STATE_TO_ABBR[lastToken] && STATE_TO_ABBR[lastToken] === city.state)) {
          score += 150;
        }
      }
    }

    if (score > 0) {
      scored.push({ city, score: score + popBonus });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxResults).map((s) => s.city);
}

/**
 * Helper to look up City and State info for any 5-digit ZIP code
 */
export function getCityDetailsForZip(zip: string): { name: string; state: string; label: string; lat?: number; lng?: number } | null {
  const cleanZip = zip.trim();
  const found = CITIES.find((c) => c.zipCode === cleanZip || c.additionalZips?.includes(cleanZip));
  if (found) {
    const isAdditional = found.zipCode !== cleanZip && found.additionalZips?.includes(cleanZip);
    return {
      name: found.name,
      state: found.state,
      label: isAdditional ? `${found.name}, ${found.state} (${cleanZip})` : `${found.name}, ${found.state}`,
      lat: found.lat,
      lng: found.lng,
    };
  }
  return null;
}
