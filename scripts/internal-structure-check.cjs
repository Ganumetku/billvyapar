const Ajv = require('ajv');

// INTERNAL STRUCTURAL CONSISTENCY CHECK
// NOTE: This schema was authored internally within this repository for basic structure validation.
// It is NOT an official schema downloaded from GSTN or gst.gov.in.
const internalGstr1StructureSchema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  title: 'Internal Structural Consistency Check for GSTR-1 Export',
  type: 'object',
  required: ['gstin', 'fp', 'version', 'cur_gt', 'b2b', 'b2cl', 'b2cs', 'hsn'],
  properties: {
    gstin: {
      type: 'string',
      pattern: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$',
      description: '15-digit GSTIN of the taxpayer'
    },
    fp: {
      type: 'string',
      pattern: '^(0[1-9]|1[0-2])[0-9]{4}$',
      description: 'Tax filing period MMYYYY'
    },
    version: {
      type: 'string',
      description: 'GSTR-1 Schema version'
    },
    cur_gt: {
      type: 'number',
      minimum: 0,
      description: 'Current Gross Turnover'
    },
    b2b: {
      type: 'array',
      items: {
        type: 'object',
        required: ['ctin', 'inv'],
        properties: {
          ctin: {
            type: 'string',
            pattern: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$'
          },
          inv: {
            type: 'array',
            items: {
              type: 'object',
              required: ['inum', 'idt', 'val', 'pos', 'rchrg', 'inv_typ', 'itms'],
              properties: {
                inum: { type: 'string', maxLength: 16 },
                idt: { type: 'string', pattern: '^[0-3][0-9]-[0-1][0-9]-[0-9]{4}$' },
                val: { type: 'number' },
                pos: { type: 'string', pattern: '^[0-9]{2}$' },
                rchrg: { type: 'string', enum: ['Y', 'N'] },
                inv_typ: { type: 'string' },
                itms: {
                  type: 'array',
                  items: {
                    type: 'object',
                    required: ['num', 'itm_det'],
                    properties: {
                      num: { type: 'number' },
                      itm_det: {
                        type: 'object',
                        required: ['rt', 'txval', 'iamt', 'camt', 'samt', 'csamt'],
                        properties: {
                          rt: { type: 'number' },
                          txval: { type: 'number' },
                          iamt: { type: 'number' },
                          camt: { type: 'number' },
                          samt: { type: 'number' },
                          csamt: { type: 'number' }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    b2cl: {
      type: 'array',
      items: {
        type: 'object',
        required: ['pos', 'inv'],
        properties: {
          pos: { type: 'string', pattern: '^[0-9]{2}$' },
          inv: {
            type: 'array',
            items: {
              type: 'object',
              required: ['inum', 'idt', 'val', 'itms'],
              properties: {
                inum: { type: 'string', maxLength: 16 },
                idt: { type: 'string', pattern: '^[0-3][0-9]-[0-1][0-9]-[0-9]{4}$' },
                val: { type: 'number' },
                itms: { type: 'array' }
              }
            }
          }
        }
      }
    },
    b2cs: {
      type: 'array',
      items: {
        type: 'object',
        required: ['sply_ty', 'pos', 'rt', 'txval', 'iamt', 'camt', 'samt', 'csamt'],
        properties: {
          sply_ty: { type: 'string', enum: ['INTER', 'INTRA'] },
          pos: { type: 'string', pattern: '^[0-9]{2}$' },
          rt: { type: 'number' },
          txval: { type: 'number' },
          iamt: { type: 'number' },
          camt: { type: 'number' },
          samt: { type: 'number' },
          csamt: { type: 'number' }
        }
      }
    },
    hsn: {
      type: 'object',
      required: ['data'],
      properties: {
        data: {
          type: 'array',
          items: {
            type: 'object',
            required: ['num', 'hsn_sc', 'desc', 'uqc', 'qty', 'val', 'txval', 'iamt', 'camt', 'samt', 'csamt'],
            properties: {
              num: { type: 'number' },
              hsn_sc: { type: 'string' },
              desc: { type: 'string' },
              uqc: { type: 'string' },
              rt: { type: 'number' },
              qty: { type: 'number' },
              val: { type: 'number' },
              txval: { type: 'number' },
              iamt: { type: 'number' },
              camt: { type: 'number' },
              samt: { type: 'number' },
              csamt: { type: 'number' }
            }
          }
        }
      }
    }
  }
};

module.exports = { internalGstr1StructureSchema };
