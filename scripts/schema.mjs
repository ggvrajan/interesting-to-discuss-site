import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

export function createArticleValidator(schema) {
 const ajv=new Ajv2020({allErrors:true,strict:true,strictRequired:false});
 addFormats(ajv);
 const validate=ajv.compile(schema);
 return record=>{
  if(!validate(record))throw Error("Article schema validation failed ("+(record?.id||"unknown")+"): "+ajv.errorsText(validate.errors,{separator:"; "}));
  return record;
 };
}
