// A made-up case, in the shape of a Lawphil page. None of it is real.
const long = " The records show the dates of each delivery and the amounts that were paid for them.";
export const SORTED = [
  "The Antecedents",
  "Mabuhay Trading Corporation sold rice to Pedro Reyes on March 3, 2011 under a written contract for one hundred sacks." + long,
  "Reyes refused to pay because forty sacks arrived spoiled, and Mabuhay Trading filed a complaint for sum of money." + long,
  "The RTC Ruling",
  "On June 9, 2012, the Regional Trial Court ordered Reyes to pay the full price of the one hundred sacks." + long,
  "The Issue",
  "Whether a buyer must pay the full price for goods that were delivered spoiled.",
  "Our Ruling",
  "The petition is meritorious. Under the Civil Code, a buyer may withhold a proportionate part of the price for defective goods." + long,
  "WHEREFORE, the petition is GRANTED. Reyes shall pay only for the sixty sacks delivered in good condition. SO ORDERED.",
];
export const page = (body: string[], head = "") => `<html><head><title>G.R. No. 999999</title><style>p{}</style></head><body><table id="lwphl"><tr><td><blockquote>
<p align="center">Republic of the Philippines<br><b>SUPREME COURT</b><br>Manila</p><p align="center">THIRD DIVISION</p>
<p>G.R. No. 999999 <sup>*</sup>, April 5, 2016</p>
${head || `<p><b>PEDRO REYES JR.,</b> Petitioner,<br>vs.<br><b>MABUHAY TRADING CORPORATION AND JUAN DELA CRUZ,</b> Respondents.</p>`}
<p align="center">D E C I S I O N</p><p><b>PERALTA,</b> <i>J.:</i></p>
${body.map((p) => `<p>${p}<a href="#fnt1"><sup>1</sup></a></p>`).join("\n")}
<p>MARIA SANTOS<br>Associate Justice</p><p>Footnotes</p><p><sup>1</sup> Rollo, pp. 1-2.</p></blockquote></td></tr></table></body></html>`;
export const URL_ = "https://lawphil.net/judjuris/juri2016/apr2016/gr_999999_2016.html";
