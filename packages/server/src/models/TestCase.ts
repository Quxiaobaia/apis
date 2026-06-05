/**
 * TestCase model - YApi-style test case for interface testing
 */
import { prop, modelOptions, index } from '@typegoose/typegoose';
import { Types, Schema } from 'mongoose';

export class TestCaseQueryItem {
  @prop({ type: String, required: true, default: ''  })
  name!: string;

  @prop({ type: String, default: ''  })
  value!: string;

  @prop({ type: Boolean, default: true  })
  enable!: boolean;
}

export class TestCaseHeaderItem {
  @prop({ type: String, required: true, default: ''  })
  name!: string;

  @prop({ type: String, default: ''  })
  value!: string;
}

export class TestCaseFormItem {
  @prop({ type: String, required: true, default: ''  })
  name!: string;

  @prop({ type: String, default: ''  })
  value!: string;

  @prop({ type: Boolean, default: true  })
  enable!: boolean;
}

export class TestCasePathParamItem {
  @prop({ type: String, required: true, default: ''  })
  name!: string;

  @prop({ type: String, default: ''  })
  value!: string;
}

@index({ colId: 1 })
@index({ projectId: 1 })
@index({ interfaceId: 1 })
@modelOptions({
  schemaOptions: {
    collection: 'test_cases',
    timestamps: true,
  },
  options: {
    allowMixed: 0,
  },
})
export class TestCaseClass {
  @prop({ type: String, required: true, trim: true, maxlength: 200  })
  casename!: string;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'UserClass' })
  uid!: Types.ObjectId;

  @prop({ type: String, default: 'default', trim: true  })
  colId!: string;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ProjectClass' })
  projectId!: Types.ObjectId;

  @prop({ required: true, type: () => Types.ObjectId, ref: 'ApiEndpointClass' })
  interfaceId!: Types.ObjectId;

  @prop({ type: Number, default: 0  })
  index!: number;

  @prop({ type: String, default: ''  })
  caseEnv!: string;

  // Request params
  @prop({ type: () => [TestCaseQueryItem], default: [] })
  reqQuery!: TestCaseQueryItem[];

  @prop({ type: () => [TestCaseHeaderItem], default: [] })
  reqHeaders!: TestCaseHeaderItem[];

  @prop({ type: () => [TestCasePathParamItem], default: [] })
  reqParams!: TestCasePathParamItem[];

  @prop({ type: () => [TestCaseFormItem], default: [] })
  reqBodyForm!: TestCaseFormItem[];

  @prop({ type: String, default: ''  })
  reqBodyOther!: string;

  // Test result
  @prop({ type: String, default: ''  })
  testResBody!: string;

  @prop({ type: Schema.Types.Mixed, default: {} })
  testResHeader!: Record<string, unknown>;

  @prop({ type: String, enum: ['ok', 'invalid', 'error', ''],
    default: '',
   })
  testStatus!: string;

  // Test script
  @prop({ type: Boolean, default: false  })
  enableScript!: boolean;

  @prop({ type: String, default: ''  })
  testScript!: string;

  // Mock verify
  @prop({ type: Boolean, default: false  })
  mockVerify!: boolean;
}
