import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'isMatch', async: false })
export class CompareConstraint implements ValidatorConstraintInterface {
  validate(currentValue: string, ValidationArguments: ValidationArguments) {
    if (
      currentValue !==
      (ValidationArguments.object as Record<string, any>)[
        ValidationArguments.constraints[0]
      ]
    ) {
      return false;
    }

    return true;
  }

  defaultMessage(ValidationArguments: ValidationArguments) {
    // console.log(ValidationArguments);
    return `${ValidationArguments?.property} mismatch with ${[
      ValidationArguments.constraints[0],
    ]}`;
  }
}

export function IsMatch(
  property: string,
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    // console.log(object, propertyName);
    registerDecorator({
      name: 'isMatch',
      target: object.constructor,
      propertyName: propertyName,
      constraints: [property],
      options: validationOptions,
      validator: CompareConstraint,
    });
  };
}
