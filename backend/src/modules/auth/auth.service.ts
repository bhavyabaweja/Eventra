import type { LoginInput, RegisterInput } from './auth.schemas.js';
import type { PasswordHasher } from './password-hasher.js';
import type { TokenIssuer } from './token-issuer.js';
import type { PublicUser, UserRecord } from './user.js';
import type { UserRepository } from './user.repository.js';

export interface AuthServiceDependencies {
  users: UserRepository;
  passwordHasher: PasswordHasher;
  tokenIssuer: TokenIssuer;
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}

/** Copies only the safe fields, so a password hash can never leak by accident. */
function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

/** Authentication use cases. Knows nothing about HTTP. */
export class AuthService {
  constructor(private readonly dependencies: AuthServiceDependencies) {}

  /**
   * Registers a new user. Always creates a regular USER; admins come from the seed script.
   * The role is fixed here and never read from the input.
   * @throws EmailAlreadyRegisteredError if the email is taken.
   */
  async register(input: RegisterInput): Promise<PublicUser> {
    const passwordHash = await this.dependencies.passwordHasher.hash(input.password);

    const user = await this.dependencies.users.create({
      email: input.email,
      name: input.name,
      passwordHash,
      role: 'USER',
    });

    return toPublicUser(user);
  }

  /**
   * Checks the credentials and issues an access token.
   * @throws InvalidCredentialsError for a wrong password or an unknown email, identically.
   */
  login(_input: LoginInput): Promise<LoginResult> {
    return Promise.reject(new Error('not implemented'));
  }
}
