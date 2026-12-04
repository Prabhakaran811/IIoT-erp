// Original billing profile used until an administrator saves a company profile.
export const company = {
  name: "VEYON Automation & IIoT",
  address: "DOOR NO. 9, SITE NO.G, KEERANATHAM ROAD, KARATTUMEDU, COMIBATORE- 641035",
  pincode: "",
  phone: " 63829 34206",
  email: "",
  gstin: "",
  pan: "",
  cin: "",
  state: "Tamil Nadu",
  stateCode: "33",
  jurisdiction: "COIMBATORE",
  bank: {
    accountName: "Surya S",
    name: "STATE BANK OF INDIA",
    accountNo: "40734252504",
    branch: "LALGUDI, TRICHY",
    ifsc: "SBIN0000985",
    upi: "",
  },
};

export type CompanyDetails = typeof company;
