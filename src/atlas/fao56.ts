// Allen, Pereira, Raes & Smith (1998), FAO Irrigation and Drainage Paper 56,
// ch. 6 table 12. These single crop coefficients are reference conditions.
// The legacy sandbox's water balance and growth stages are not FAO-56 outputs.
export const fao56URL='https://www.fao.org/4/X0490E/x0490e0b.htm';

type ReferenceRow={
  row:string;
  condition:string;
  values:[number,number,number];
};
const example=(row:string,condition:string,values:ReferenceRow['values']):ReferenceRow=>({row,condition,values});
export const fao56={
  rice:example('Rice','末期 0.90–0.60，取 0.90。',[1.05,1.20,.90]),
  wheat:example('Winter Wheat / with frozen soils','冻土示例。非冻土初期为 0.70。末期 0.25–0.40，取 0.40。',[.40,1.15,.40]),
  rapeseed:example('Oil Crops / Rapeseed, Canola','初期取油料作物组值。中期 1.00–1.15，示例取 1.10。',[.35,1.10,.35]),
  maize:example('Cereals / Maize, Field (grain)','初期取谷物组值。籽粒玉米末期 0.60–0.35，示例取 0.60。',[.30,1.20,.60]),
  cotton:example('Fibre Crops / Cotton','初期取纤维作物组值。中期 1.15–1.20，末期 0.70–0.50，示例取区间内的值。',[.35,1.15,.65]),
  soybean:example('Legumes / Soybeans','初期取豆科组值。',[.40,1.15,.50]),
  eggplant:example('Solanum Family / Egg Plant','初期取茄科组值。',[.60,1.05,.90]),
  tomato:example('Solanum Family / Tomato','初期取茄科组值。末期 0.70–0.90，示例取 0.85。',[.60,1.15,.85]),
  strawberry:example('Strawberries','草莓行。',[.40,.85,.75]),
  cucumber:example('Cucumber / Fresh Market','鲜食黄瓜。机械采收另列。',[.60,1,.75]),
  pear:example('Apples, Cherries, Pears','地面无覆盖，有致死性霜冻的示例。',[.45,.95,.70]),
  apple:example('Apples, Cherries, Pears','地面无覆盖，有致死性霜冻的示例。',[.45,.95,.70]),
  peach:example('Apricots, Peaches, Stone Fruit','地面无覆盖，有致死性霜冻的示例。',[.45,.90,.65]),
};
