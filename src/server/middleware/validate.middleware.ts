import type { Request, Response, NextFunction } from "../http/types";
import { type ZodType, ZodError } from "zod";

export interface ValidationSchema {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export const validate = (schema: ValidationSchema | ZodType) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Check if schema is direct Zod schema or { body, query, params }
      if ("parseAsync" in schema && typeof schema.parseAsync === "function") {
        req.body = await schema.parseAsync(req.body);
        return next();
      }

      const valSchema = schema as ValidationSchema;

      if (valSchema.body) {
        req.body = await valSchema.body.parseAsync(req.body);
      }
      if (valSchema.query) {
        req.query = (await valSchema.query.parseAsync(req.query)) as any;
      }
      if (valSchema.params) {
        req.params = (await valSchema.params.parseAsync(req.params)) as any;
      }

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const issues = error.issues.map((err) => ({
          field: err.path.join("."),
          message: err.message,
        }));

        res.status(400).json({
          status: "fail",
          message: issues[0]?.message || "अमान्य डेटा प्रविष्टि (Validation Error)",
          errors: issues,
        });
        return;
      }

      next(error);
    }
  };
};

export const validateBody = (schema: ZodType) => validate({ body: schema });